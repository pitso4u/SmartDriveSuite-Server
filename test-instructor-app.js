/**
 * Test Script for Instructor Tablet App API
 * Run: node test-instructor-app.js
 */

const axios = require('axios');
const bcrypt = require('bcrypt');
const { query } = require('./db');

const BASE_URL = 'http://localhost:3003';
let accessToken = '';
let vehicleId = '';
let sessionId = '';

// Colors for console output
const colors = {
    reset: '\x1b[0m',
    green: '\x1b[32m',
    red: '\x1b[31m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m'
};

function log(message, color = 'reset') {
    console.log(`${colors[color]}${message}${colors.reset}`);
}

function logTest(name) {
    console.log('\n' + '='.repeat(60));
    log(`Testing: ${name}`, 'blue');
    console.log('='.repeat(60));
}

async function setupTestData() {
    log('\n📋 Setting up test data...', 'yellow');
    
    try {
        // Create test instructor
        const passwordHash = await bcrypt.hash('test123', 10);
        
        await query(`
            INSERT INTO instructors (username, password_hash, instructor_name, email, contact_number, role, status, is_active)
            VALUES ('test_instructor', $1, 'Test Instructor', 'test@smartdrive.com', '1234567890', 'instructor', 'Active', true)
            ON CONFLICT (username) DO NOTHING
        `, [passwordHash]);
        
        log('✓ Test instructor created', 'green');
        
        // Create admin instructor
        await query(`
            INSERT INTO instructors (username, password_hash, instructor_name, email, contact_number, role, status, is_active)
            VALUES ('admin_instructor', $1, 'Admin Instructor', 'admin@smartdrive.com', '0987654321', 'admin', 'Active', true)
            ON CONFLICT (username) DO NOTHING
        `, [await bcrypt.hash('admin123', 10)]);
        
        log('✓ Admin instructor created', 'green');
        
        // Ensure we have at least one active learner
        const learnerCheck = await query('SELECT learner_id FROM learners WHERE status = $1 LIMIT 1', ['Active']);
        if (learnerCheck.rows.length === 0) {
            log('⚠️  No active learners found. Please create a learner first.', 'yellow');
        } else {
            log(`✓ Using learner ID: ${learnerCheck.rows[0].learner_id}`, 'green');
        }
        
    } catch (error) {
        log(`❌ Setup error: ${error.message}`, 'red');
    }
}

async function testInstructorLogin() {
    logTest('Instructor Login');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/v1/instructor-auth/login`, {
            username: 'test_instructor',
            password: 'test123'
        });
        
        accessToken = response.data.accessToken;
        
        log('✓ Login successful', 'green');
        log(`  Access Token: ${accessToken.substring(0, 20)}...`, 'green');
        log(`  Instructor: ${response.data.instructor.name}`, 'green');
        log(`  Role: ${response.data.instructor.role}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ Login failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testCreateVehicle() {
    logTest('Create Vehicle (Admin)');
    
    try {
        // Login as admin
        const adminLogin = await axios.post(`${BASE_URL}/api/v1/instructor-auth/login`, {
            username: 'admin_instructor',
            password: 'admin123'
        });
        
        const adminToken = adminLogin.data.accessToken;
        
        const response = await axios.post(`${BASE_URL}/api/v1/vehicles`, {
            code: 'CODE8',
            plate_number: `TEST${Date.now()}`,
            current_odometer: 50000,
            notes: 'Test vehicle for instructor app'
        }, {
            headers: { Authorization: `Bearer ${adminToken}` }
        });
        
        vehicleId = response.data.vehicle.id;
        
        log('✓ Vehicle created successfully', 'green');
        log(`  Vehicle ID: ${vehicleId}`, 'green');
        log(`  Plate: ${response.data.vehicle.plate_number}`, 'green');
        log(`  Odometer: ${response.data.vehicle.current_odometer} km`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ Create vehicle failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testGetVehicles() {
    logTest('Get Vehicles List');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/v1/vehicles?is_active=true`, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log(`✓ Retrieved ${response.data.count} active vehicles`, 'green');
        
        if (response.data.vehicles.length > 0) {
            const vehicle = response.data.vehicles[0];
            log(`  Example: ${vehicle.code} - ${vehicle.plate_number} (${vehicle.current_odometer} km)`, 'green');
        }
        
        return true;
    } catch (error) {
        log(`❌ Get vehicles failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testGenerateQRCode() {
    logTest('Generate QR Code for Learner');
    
    try {
        // Get first learner
        const learnerResult = await query('SELECT learner_id FROM learners LIMIT 1');
        if (learnerResult.rows.length === 0) {
            log('⚠️  No learners found, skipping QR test', 'yellow');
            return true;
        }
        
        const learnerId = learnerResult.rows[0].learner_id;
        
        // Login as admin
        const adminLogin = await axios.post(`${BASE_URL}/api/v1/instructor-auth/login`, {
            username: 'admin_instructor',
            password: 'admin123'
        });
        
        const response = await axios.post(`${BASE_URL}/api/v1/qr-codes/generate/${learnerId}`, {}, {
            headers: { Authorization: `Bearer ${adminLogin.data.accessToken}` }
        });
        
        log('✓ QR Code generated', 'green');
        log(`  Learner: ${response.data.learnerName}`, 'green');
        log(`  QR Code: ${response.data.qrCode.substring(0, 30)}...`, 'green');
        log(`  URL: ${response.data.qrUrl}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ QR generation failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testScanQRCode() {
    logTest('Scan QR Code');
    
    try {
        // Get learner with QR code
        const learnerResult = await query('SELECT qr_code FROM learners WHERE qr_code IS NOT NULL LIMIT 1');
        if (learnerResult.rows.length === 0) {
            log('⚠️  No learners with QR codes found, skipping scan test', 'yellow');
            return true;
        }
        
        const qrCode = learnerResult.rows[0].qr_code;
        
        const response = await axios.post(`${BASE_URL}/api/v1/qr-codes/scan`, {
            qrCode: qrCode
        }, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log('✓ QR Code scanned successfully', 'green');
        log(`  Learner: ${response.data.learner.name}`, 'green');
        log(`  Package: ${response.data.learner.packageType || 'None'}`, 'green');
        log(`  Total Hours: ${response.data.learner.totalHours}`, 'green');
        log(`  Total KM: ${response.data.learner.totalKm}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ QR scan failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testStartSession() {
    logTest('Start Driving Session');
    
    try {
        // Get learner
        const learnerResult = await query('SELECT learner_id FROM learners WHERE status = $1 LIMIT 1', ['Active']);
        if (learnerResult.rows.length === 0) {
            log('⚠️  No active learners found, skipping session test', 'yellow');
            return false;
        }
        
        const learnerId = learnerResult.rows[0].learner_id;
        
        const response = await axios.post(`${BASE_URL}/api/v1/sessions/start`, {
            learnerId: learnerId,
            vehicleId: vehicleId,
            startKm: 50000,
            startTime: new Date().toISOString(),
            clientId: 'test-client-uuid-123',
            deviceId: 'test-device-456'
        }, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        sessionId = response.data.session.id;
        
        log('✓ Session started successfully', 'green');
        log(`  Session ID: ${sessionId}`, 'green');
        log(`  Learner ID: ${response.data.session.learnerId}`, 'green');
        log(`  Vehicle ID: ${response.data.session.vehicleId}`, 'green');
        log(`  Start KM: ${response.data.session.startKm}`, 'green');
        log(`  Status: ${response.data.session.status}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ Start session failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testGetSession() {
    logTest('Get Session Details');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/v1/sessions/${sessionId}`, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log('✓ Session retrieved successfully', 'green');
        log(`  Learner: ${response.data.session.learner_name}`, 'green');
        log(`  Vehicle: ${response.data.session.vehicle_code} - ${response.data.session.vehicle_plate}`, 'green');
        log(`  Status: ${response.data.session.status}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ Get session failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testEndSession() {
    logTest('End Driving Session');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/v1/sessions/end`, {
            sessionId: sessionId,
            endKm: 50025.5,
            endTime: new Date().toISOString(),
            notes: 'Great session! Student improved parallel parking.',
            activityLog: [
                {
                    type: 'driving',
                    activity: 'Highway driving',
                    duration: '30 minutes'
                },
                {
                    type: 'practice',
                    activity: 'Parallel parking',
                    duration: '20 minutes'
                }
            ]
        }, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log('✓ Session ended successfully', 'green');
        log(`  Total KM: ${response.data.session.totalKm}`, 'green');
        log(`  Total Time: ${response.data.session.totalTime}`, 'green');
        log(`  Status: ${response.data.session.status}`, 'green');
        log(`  Notes: ${response.data.session.notes}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ End session failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testDeviceRegistration() {
    logTest('Device Registration for Push Notifications');
    
    try {
        const response = await axios.post(`${BASE_URL}/api/v1/notifications/devices/register`, {
            deviceToken: 'test-device-token-' + Date.now(),
            deviceType: 'android',
            deviceName: 'Samsung Galaxy Tab S7',
            appVersion: '1.0.0',
            osVersion: 'Android 12'
        }, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log('✓ Device registered successfully', 'green');
        log(`  Device: ${response.data.device.device_name}`, 'green');
        log(`  Type: ${response.data.device.device_type}`, 'green');
        log(`  App Version: ${response.data.device.app_version}`, 'green');
        
        return true;
    } catch (error) {
        log(`❌ Device registration failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function testSyncStatus() {
    logTest('Sync Status Check');
    
    try {
        const response = await axios.get(`${BASE_URL}/api/v1/sync/status`, {
            headers: { Authorization: `Bearer ${accessToken}` }
        });
        
        log('✓ Sync status retrieved', 'green');
        log(`  Unsynced Count: ${response.data.syncStatus.unsyncedCount}`, 'green');
        log(`  Last Sync: ${response.data.syncStatus.lastSync || 'Never'}`, 'green');
        
        if (response.data.syncStatus.activeSession) {
            log(`  Active Session: ${response.data.syncStatus.activeSession.id}`, 'green');
        }
        
        return true;
    } catch (error) {
        log(`❌ Sync status failed: ${error.response?.data?.message || error.message}`, 'red');
        return false;
    }
}

async function runAllTests() {
    log('\n🚀 Starting Instructor Tablet App API Tests\n', 'blue');
    
    await setupTestData();
    
    const tests = [
        testInstructorLogin,
        testCreateVehicle,
        testGetVehicles,
        testGenerateQRCode,
        testScanQRCode,
        testStartSession,
        testGetSession,
        testEndSession,
        testDeviceRegistration,
        testSyncStatus
    ];
    
    let passed = 0;
    let failed = 0;
    
    for (const test of tests) {
        const result = await test();
        if (result) {
            passed++;
        } else {
            failed++;
        }
        await new Promise(resolve => setTimeout(resolve, 500)); // Brief pause between tests
    }
    
    console.log('\n' + '='.repeat(60));
    log(`\n📊 Test Results: ${passed} passed, ${failed} failed`, passed === tests.length ? 'green' : 'yellow');
    console.log('='.repeat(60) + '\n');
}

// Run tests
runAllTests()
    .then(() => {
        log('✅ All tests completed!', 'green');
        process.exit(0);
    })
    .catch((error) => {
        log(`❌ Test suite failed: ${error.message}`, 'red');
        console.error(error);
        process.exit(1);
    });

