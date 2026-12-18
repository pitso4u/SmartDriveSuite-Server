const express = require('express');
const https = require('https');
const cors = require('cors');
const os = require('os');
const fs = require('fs');
const osu = require('node-os-utils');
const cpu = osu.cpu;
const mem = osu.mem;
const drive = osu.drive;
const netstat = osu.netstat;
const winos = osu.os;
const platform = os.platform();
const dgram = require('dgram');
require('dotenv').config();
const router = express.Router();
const db = require('./db'); // Import the database
const logger = require('./logger'); // Import the logger

// Import routes
const learnersRoutes = require('./routes/learnersRoutes');
const progressTrackingRoutes = require('./routes/progress_trackingRoutes');
const questionsRoutes = require('./routes/questionsRoutes');
const packages4LearnersRoutes = require('./routes/packages4LearnersRoutes');
const scheduleRoutes = require('./routes/scheduleRoutes');
const learnerPackagesRouter = require('./routes/learner_packageRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const controlsRoutes = require('./routes/controlsRoutes');
const signsRoutes = require('./routes/signsRoutes');
const rulesRoutes = require('./routes/rulesRoutes');
const adminAuthRoutes = require('./routes/adminAuthRoutes');
const questionsAuditRoutes = require('./routes/questionsAuditRoutes');
const instructorsRoutes = require('./routes/instructorsRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const vehiclesRoutes = require('./routes/vehiclesRoutes');
const enrollmentsRoutes = require('./routes/enrollmentsRoutes');
const paymentsRoutes = require('./routes/paymentsRoutes');
const dailyCashupRoutes = require('./routes/dailyCashupRoutes');
const testBookingsRoutes = require('./routes/testBookingsRoutes');
const lessonDetailsRoutes = require('./routes/lessonDetailsRoutes');
const learnersLicenseInfoRoutes = require('./routes/learnersLicenseInfoRoutes');
const notificationsRoutes = require('./routes/notificationsRoutes');
const coursePricingRoutes = require('./routes/coursePricingRoutes');
const lessonPricingRoutes = require('./routes/lessonPricingRoutes');
const specialCoursesRoutes = require('./routes/specialCoursesRoutes');
const dailyVehicleLogsRoutes = require('./routes/dailyVehicleLogsRoutes');
const vehicleMaintenanceRoutes = require('./routes/vehicleMaintenanceRoutes');
const sessionsRoutes = require('./routes/sessionsRoutes');
const multer = require('multer');
const path = require('path');

// Packaged builds must read and write customer data beside the executable,
// rather than inside pkg's read-only snapshot filesystem.
const RUNTIME_ROOT = process.pkg ? path.dirname(process.execPath) : __dirname;
const UPLOADS_DIR = path.join(RUNTIME_ROOT, 'uploads');
const ADMIN_APP_DIR = process.pkg
    ? path.join(RUNTIME_ROOT, 'admin-app')
    : path.join(RUNTIME_ROOT, 'admin-app', 'dist');
const CLIENT_TEST_DIR = process.pkg
    ? path.join(RUNTIME_ROOT, 'client-test-app')
    : path.join(RUNTIME_ROOT, 'client-test-app', 'dist');
const AUDIT_TOOL_DIR = path.join(RUNTIME_ROOT, 'AuditRoutes');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const PORT = process.env.PORT || 3003;
const BROADCAST_PORT = process.env.BROADCAST_PORT || 45000;
const BROADCAST_INTERVAL = process.env.BROADCAST_INTERVAL || 5000;
const MEMORY_MONITOR_INTERVAL = process.env.MEMORY_MONITOR_INTERVAL || 30000;
const MAX_UPLOAD_SIZE = process.env.MAX_UPLOAD_SIZE || '10mb';

// Set up file storage and naming for uploaded files
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, UPLOADS_DIR);
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + path.extname(file.originalname));  // Set a unique filename
    }
});

// File upload handler
const upload = multer({ 
    storage: storage,
    limits: {
        fileSize: 10 * 1024 * 1024, // 10MB limit
    },
    fileFilter: (req, file, cb) => {
        // Allow only images
        if (file.mimetype.startsWith('image/')) {
            cb(null, true);
        } else {
            cb(new Error('Only image files are allowed!'));
        }
    }
});

const app = express();

// Middleware
//
// The admin app is served from a different origin than the API (port 3001 in
// development, or the same host under /admin in the portable bundle), so
// cross-origin requests are expected. The allowed origins are restricted to
// the local addresses the apps actually use: an open CORS policy would let a
// page on any site call this API with the administrator's session token.
const ALLOWED_ORIGINS = [
    /^http:\/\/localhost:\d+$/,
    /^http:\/\/127\.0\.0\.1:\d+$/,
    // The admin app on the local network, addressed by IP.
    /^http:\/\/192\.168\.\d{1,3}\.\d{1,3}:\d+$/,
    /^http:\/\/10\.\d{1,3}\.\d{1,3}\.\d{1,3}:\d+$/,
    /^http:\/\/172\.(1[6-9]|2\d|3[01])\.\d{1,3}\.\d{1,3}:\d+$/
];

app.use(cors({
    origin: (origin, callback) => {
        // A request without an Origin header is not a cross-origin request
        // (it is a same-origin call, or a non-browser client such as the
        // server-side scripts in this repository).
        if (!origin) {
            return callback(null, true);
        }

        const allowed = ALLOWED_ORIGINS.some((pattern) => pattern.test(origin));

        if (allowed) {
            return callback(null, true);
        }

        // Not an error: the response is simply sent without the CORS headers,
        // so the browser refuses to expose it to the calling page.
        return callback(null, false);
    },
    credentials: true
}));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Enhanced logging middleware with client IP (reduced verbosity for health checks)
app.use((req, res, next) => {
    // Skip logging for health check endpoints and status endpoints to reduce noise
    if (!req.originalUrl.includes('/api/health') && !req.originalUrl.includes('/api/status') && !req.originalUrl.includes('/api/test')) {
        const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress || 
                        (req.headers['x-forwarded-for'] ? req.headers['x-forwarded-for'].split(',')[0] : 'unknown');
        logger.info(`Request: ${req.method} ${req.originalUrl} from ${clientIP}`);
        // Only log request body for non-sensitive endpoints in development
        if (process.env.NODE_ENV === 'development' && req.body && Object.keys(req.body).length > 0 && !req.originalUrl.includes('/auth/login')) {
            logger.debug(`Request body: ${JSON.stringify(req.body)}`);
        }
    }
    next();
});

app.use((err, req, res, next) => {
    console.error(`Error in ${req.method} ${req.url}: ${err.message}`);
    res.status(500).json({ success: false, message: 'Internal server error' });
});
// Routes
app.use('/api/auth', adminAuthRoutes);
app.use('/api/learner_packages', learnerPackagesRouter);
app.use('/api/learners', learnersRoutes);
app.use('/api/instructors', instructorsRoutes);
app.use('/api/progress-tracking', progressTrackingRoutes);
app.use('/api/questions', questionsRoutes);
app.use('/api/packages', packages4LearnersRoutes);
app.use('/api/schedules', scheduleRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/settings', settingsRoutes);
// Handle incorrect image paths with src/Images/ prefix
app.use('/api/uploads/src/Images', (req, res) => {
    const filename = req.path;
    res.redirect(302, `/api/uploads${filename}`);
});

app.use('/api/uploads', express.static(UPLOADS_DIR));
app.use('/api/controls', controlsRoutes);
app.use('/api/signs', signsRoutes);
app.use('/api/rules', rulesRoutes);
app.use('/api/audit', questionsAuditRoutes);
app.use('/api/vehicles', vehiclesRoutes);
app.use('/api/enrollments', enrollmentsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/daily-cashup', dailyCashupRoutes);
app.use('/api/test-bookings', testBookingsRoutes);
app.use('/api/lesson-details', lessonDetailsRoutes);
app.use('/api/learners-license-info', learnersLicenseInfoRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/course-pricing', coursePricingRoutes);
app.use('/api/lesson-pricing', lessonPricingRoutes);
app.use('/api/special-courses', specialCoursesRoutes);
app.use('/api/daily-vehicle-logs', dailyVehicleLogsRoutes);
app.use('/api/vehicle-maintenance', vehicleMaintenanceRoutes);
app.use('/api/sessions', sessionsRoutes);

// Test database connection on startup (show message once)
testDbConnection(false);

// File upload endpoint
app.post('/upload_image', upload.single('image'), (req, res) => {
    if (!req.file) {
        return res.status(400).json({ 
            imageUrl: null, 
            message: 'No file uploaded', 
            success: false 
        });
    }

    const host = req.hostname;  // Get the dynamic hostname
    const protocol = 'http';  // Use HTTP instead of HTTPS for local development
    const port = process.env.PORT || 3003;  // Use the port from the environment or default to 3003

    const imageUrl = `${protocol}://${host}:${port}/api/uploads/${req.file.filename}`;

    // Send the structured response
    return res.json({ 
        imageUrl: imageUrl,  // URL of the uploaded image
        message: 'Upload successful',  // Success message
        success: true  // Indicate success
    });
});

// Error handling middleware
app.use((err, req, res, next) => {
    logger.error(`Error: ${err.message}`);
    res.status(500).json({
        message: 'Internal server error',
        error: process.env.NODE_ENV === 'production' ? {} : err.message
    });
});

// Test connection to the database (silent version for periodic checks)
async function testDbConnection(silent = false) {
    try {
        await db.query('SELECT NOW()');
        if (!silent) {
            logger.info('Database connected...');
        }
        return true;
    } catch (error) {
        if (!silent) {
            logger.error('Error connecting to database:', error);
        }
        return false;
    }
}

// Example of getting CPU, memory, and disk usage (for initial check)
cpu.usage().then(cpuPercentage => {
    logger.info(`Initial CPU Usage: ${cpuPercentage}%`);
}).catch(err => {
    logger.warn('Could not fetch initial CPU usage:', err.message);
});

mem.info().then(info => {
    logger.info(`Initial Memory: ${info.usedMemMb}MB / ${info.totalMemMb}MB (${100 - info.freeMemPercentage}% used)`);
}).catch(err => {
    logger.warn('Could not fetch initial memory info:', err.message);
});

if (platform !== 'win32') {
    // Fetch disk info only if not on Windows
    drive.info().then(info => {
        logger.info(`Initial Disk Usage: ${info.usedGb}GB / ${info.totalGb}GB (${info.usedPercentage}% used)`);
    }).catch(err => {
        logger.warn('Could not fetch initial disk info:', err.message);
    });
}

// Rate limiting removed for internal private network use
// No need for heavy security measures in secure private environment

const interfaces = os.networkInterfaces();  // os is the correct module for network interfaces

const addresses = Object.values(interfaces)
    .flat()
    .filter(alias => alias.family === 'IPv4' && !alias.internal)
    .map(alias => alias.address);

// Test route
app.get('/test-learner', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM learners WHERE email = $1', ['test@example.com']);
        const learner = result.rows[0];
        if (learner) {
            res.json({ message: 'Learner found!', learner });
        } else {
            res.json({ message: 'Learner not found!' });
        }
    } catch (error) {
        logger.error('Error finding learner:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});


app.get('/api/get_image/:table/:id', async (req, res) => {
    const { table, id } = req.params;

    // Validate table name
    if (!['controls', 'signs'].includes(table)) {
        return res.status(400).json({ message: 'Invalid table name', success: false });
    }

    try {
        const result = await db.query(`SELECT image_url FROM ${table} WHERE question_id = $1`, [id]);
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Image not found', success: false });
        }

        const imageUrl = result.rows[0].image_url;
        return res.json({ imageUrl, success: true });
    } catch (error) {
        logger.error('Error fetching image:', error);
        return res.status(500).json({ message: 'Server error', success: false });
    }
});

// Other route handlers with similar logging...

// Simple connectivity test endpoint
app.get('/api/test', (req, res) => {
    const clientIP = req.ip || req.connection.remoteAddress || req.socket.remoteAddress || 'unknown';
    res.json({
        success: true,
        message: 'Server is reachable!',
        timestamp: new Date().toISOString(),
        clientIP: clientIP,
        serverIP: '192.168.1.108',
        port: PORT
    });
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
    try {
        // Check database connection (silent to avoid log spam)
        const dbConnected = await testDbConnection(true);
        
        // Get basic system stats
        const [cpuUsage, memInfo] = await Promise.all([
            cpu.usage().catch(() => null),
            mem.info().catch(() => null)
        ]);

        // Get disk info for Windows using winos
        let diskInfo = null;
        try {
            const driveInfo = await winos.drive.info('C:');
            diskInfo = {
                totalGb: driveInfo.totalGb,
                usedGb: driveInfo.usedGb,
                freeGb: driveInfo.freeGb,
                usedPercentage: driveInfo.usedPercentage
            };
        } catch (error) {
            logger.warn('Could not retrieve Windows disk info:', error.message);
        }

        const health = {
            status: dbConnected ? 'healthy' : 'degraded',
            timestamp: new Date().toISOString(),
            uptime: process.uptime(),
            database: {
                connected: dbConnected
            },
            system: {
                cpu: cpuUsage !== null ? `${cpuUsage}%` : 'unavailable',
                memory: memInfo ? {
                    total: memInfo.totalMemMb,
                    used: memInfo.usedMemMb,
                    free: memInfo.freeMemMb,
                    freePercentage: memInfo.freeMemPercentage
                } : 'unavailable',
                disk: diskInfo || 'unavailable',
                platform: process.platform,
                nodeVersion: process.version
            }
        };

        res.json(health);
    } catch (error) {
        logger.error('Health check error:', error);
        res.status(500).json({
            status: 'error',
            error: error.message
        });
    }
});

// Improve server stats endpoint for Windows
app.get('/api/server-stats', async (req, res) => {
    try {
        const [cpuUsage, memInfo, netInfo] = await Promise.all([
            cpu.usage().catch(err => {
                logger.error('Error fetching CPU usage:', err);
                return null;
            }),
            mem.info().catch(err => {
                logger.error('Error fetching memory info:', err);
                return null;
            }),
            netstat.inOut().catch(err => {
                logger.error('Error fetching network info:', err);
                return null;
            })
        ]);

        // Get disk info for Windows using winos
        let diskInfo = null;
        try {
            const driveInfo = await winos.drive.info('C:');
            diskInfo = {
                totalGb: driveInfo.totalGb,
                usedGb: driveInfo.usedGb,
                freeGb: driveInfo.freeGb,
                usedPercentage: driveInfo.usedPercentage
            };
        } catch (error) {
            logger.warn('Could not retrieve Windows disk info:', error.message);
        }

        res.json({
            timestamp: new Date().toISOString(),
            cpuUsage: cpuUsage ?? 0,
            memory: memInfo ?? {
                totalMemMb: 0,
                usedMemMb: 0,
                freeMemMb: 0,
                freeMemPercentage: 0
            },
            disk: diskInfo ?? {
                totalGb: 0,
                usedGb: 0,
                freeGb: 0,
                usedPercentage: 0
            },
            network: netInfo ?? {
                total: { inputMb: 0, outputMb: 0 },
                interfaces: {}
            }
        });
    } catch (error) {
        logger.error('Error fetching server stats:', error);
        res.status(500).json({ 
            message: 'Error fetching server stats',
            error: error.message
        });
    }
});

// Serve client learners test app from /client-test
app.use('/client-test', express.static(CLIENT_TEST_DIR));
app.get('/client-test/*', (req, res, next) => {
    const indexPath = path.join(CLIENT_TEST_DIR, 'index.html');
    if (!fs.existsSync(indexPath)) {
        return next();
    }
    return res.sendFile(indexPath);
});

// Serve admin app static files (for portable bundle)
app.use('/admin', express.static(ADMIN_APP_DIR));
app.get('/admin/*', (req, res, next) => {
    const indexPath = path.join(ADMIN_APP_DIR, 'index.html');
    if (!fs.existsSync(indexPath)) {
        return next();
    }
    return res.sendFile(indexPath);
});

// Serve the audit-tool UI from /audit-tool
app.get('/audit-tool', (req, res) => {
    res.sendFile(path.join(AUDIT_TOOL_DIR, 'audit-tool.html'));
});
app.use('/audit-tool-static', express.static(AUDIT_TOOL_DIR));

// ANSI color codes for terminal output
const colors = {
    reset: '\x1b[0m',
    bright: '\x1b[1m',
    green: '\x1b[32m',
    cyan: '\x1b[36m',
    yellow: '\x1b[33m',
    blue: '\x1b[34m',
    magenta: '\x1b[35m'
};

// Create HTTP server - explicitly bind to all interfaces (0.0.0.0)
const server = app.listen(PORT, '0.0.0.0', () => {
    const interfaces = os.networkInterfaces();
    const addresses = Object.values(interfaces)
        .flat()
        .filter(alias => alias.family === 'IPv4' && !alias.internal)
        .map(alias => alias.address);

    const primaryAddress = addresses[0] || 'localhost';
    
    console.log('\n' + '='.repeat(60));
    console.log(`${colors.bright}${colors.green}✓ Server Started Successfully!${colors.reset}`);
    console.log('='.repeat(60));
    console.log(`${colors.cyan}Port:${colors.reset} ${colors.bright}${PORT}${colors.reset}`);
    console.log(`${colors.cyan}All IP Addresses:${colors.reset} ${addresses.join(', ')}`);
    console.log(`\n${colors.bright}${colors.yellow}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}`);
    console.log(`${colors.bright}${colors.green}Connect using this IP:${colors.reset}`);
    console.log(`${colors.bright}${colors.magenta}  http://${primaryAddress}:${PORT}${colors.reset}`);
    console.log(`${colors.bright}${colors.yellow}━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━${colors.reset}\n`);
    
    // Also log to logger for file logging
    logger.info(`Server is running on port ${PORT}`);
    logger.info(`Server accessible at: http://${primaryAddress}:${PORT}`);
});

// Enhanced connection logging (reduced verbosity)
server.on('connection', (socket) => {
    // Only log connections, not disconnections (too verbose)
    socket.on('error', (err) => {
        const clientAddress = `${socket.remoteAddress}:${socket.remotePort}`;
        logger.error(`Socket error from ${clientAddress}:`, err.message);
    });
});

// Enhanced error logging
server.on('error', (err) => {
    logger.error(`Server error:`, err);
});

// Create UDP socket for broadcasting
const broadcastSocket = dgram.createSocket({ type: 'udp4', reuseAddr: true });

// Track server status
let serverStatus = {
    isReady: false,
    lastBroadcast: null,
    dbConnected: false,
    startTime: new Date()
};

broadcastSocket.bind(() => {
    broadcastSocket.setBroadcast(true);
});

// Broadcast server status more frequently initially, then slow down
const INITIAL_BROADCAST_INTERVAL = 1000; // 1 second
const NORMAL_BROADCAST_INTERVAL = 5000;  // 5 seconds
let currentBroadcastInterval = INITIAL_BROADCAST_INTERVAL;
let broadcastAttempts = 0;

const broadcastServerStatus = async () => {
    // Check database connection (silent to avoid log spam)
    serverStatus.dbConnected = await testDbConnection(true);
    serverStatus.isReady = serverStatus.dbConnected;
    
    const interfaces = os.networkInterfaces();
    const addresses = Object.values(interfaces)
        .flat()
        .filter(alias => alias.family === 'IPv4' && !alias.internal)
        .map(alias => alias.address);

    const message = Buffer.from(JSON.stringify({
        type: 'server_status',
        status: serverStatus,
        addresses: addresses,
        port: PORT
    }));

    addresses.forEach(address => {
        const broadcastAddress = address.split('.').slice(0, 3).concat(['255']).join('.');
        broadcastSocket.send(message, 0, message.length, BROADCAST_PORT, broadcastAddress, (err) => {
            if (err) {
                logger.error(`Error broadcasting to ${broadcastAddress}: ${err}`);
            } else {
                // Don't log successful broadcasts to reduce console noise
                // Only log errors if broadcast fails
                serverStatus.lastBroadcast = new Date();
            }
        });
    });

    broadcastAttempts++;
    
    // After 30 seconds, switch to normal interval
    if (broadcastAttempts === 30) {
        clearInterval(broadcastInterval);
        currentBroadcastInterval = NORMAL_BROADCAST_INTERVAL;
        broadcastInterval = setInterval(broadcastServerStatus, currentBroadcastInterval);
        logger.info('Switching to normal broadcast interval');
    }
};

let broadcastInterval = setInterval(broadcastServerStatus, currentBroadcastInterval);

// Add a status endpoint
app.get('/api/status', (req, res) => {
    res.json({
        status: serverStatus,
        uptime: Date.now() - serverStatus.startTime,
        memory: process.memoryUsage(),
        broadcast: {
            interval: currentBroadcastInterval,
            attempts: broadcastAttempts
        }
    });
});

// Handle UDP socket errors
broadcastSocket.on('error', (err) => {
    logger.error(`UDP broadcast error:\n${err.stack}`);
    broadcastSocket.close();
});

//app.post('/api/learners/authenticate', async (req, res) => {
    // const { username, password } = req.body;
    // console.log("Login attempt:", username);

    // if (!username || !password) {
    //     console.error("Missing credentials");
    //     return res.status(400).json({ message: 'Username and password are required' });
    // }

    // try {
    //     const result = await db.query('SELECT * FROM learners WHERE username = $1', [username]);
    //     console.log("Query result:", result.rows);

    //     if (result.rows.length > 0) {
    //         const user = result.rows[0];

    //         // If passwords are hashed, compare hashes here
    //         if (user.password === password) {  
    //             console.log("User authenticated successfully");
    //             return res.json({ message: 'Authentication successful', user });
    //         } else {
    //             console.warn("Invalid password for:", username);
    //             return res.status(401).json({ message: 'Invalid username or password' });
    //         }
    //     } else {
    //         console.warn("User not found:", username);
    //         return res.status(401).json({ message: 'Invalid username or password' });
    //     }
    // } catch (error) {
    //     console.error("Authentication error:", error);
    //     return res.status(500).json({ message: 'Internal server error' });
    // }
//});
// Authentication is handled in learnersRoutes.js
// Removed duplicate authentication endpoint for simplicity

// Also, I notice your memory usage is very high (96.09%). 
// Let's add better memory monitoring and garbage collection suggestions:

// Add this after your existing monitoring interval
const memoryMonitoringInterval = 30000; // 30 seconds

setInterval(async () => {
    const memInfo = await mem.info();
    
    if (memInfo.freeMemPercentage < 10) {
        logger.error(`Critical memory situation: Only ${memInfo.freeMemPercentage}% available`);
        logger.info('Suggesting manual garbage collection...');
        if (global.gc) {
            global.gc();
            logger.info('Manual garbage collection completed');
        }
    } else if (memInfo.freeMemPercentage < 20) {
        logger.warn(`Low memory warning: ${memInfo.freeMemPercentage}% available`);
    }
    
    // Log detailed memory usage in development
    if (process.env.NODE_ENV === 'development') {
        const used = process.memoryUsage();
        logger.info('Memory usage details:', {
            rss: `${Math.round(used.rss / 1024 / 1024 * 100) / 100} MB`,
            heapTotal: `${Math.round(used.heapTotal / 1024 / 1024 * 100) / 100} MB`,
            heapUsed: `${Math.round(used.heapUsed / 1024 / 1024 * 100) / 100} MB`,
            external: `${Math.round(used.external / 1024 / 1024 * 100) / 100} MB`
        });
    }
}, memoryMonitoringInterval);

// Background job to mark offline users after timeout (runs every minute)
const SESSION_TIMEOUT_SECONDS = 45; // Mark as offline if last_seen is older than 45 seconds
const SESSION_CLEANUP_INTERVAL = 60000; // Run every 60 seconds (1 minute)

// Admin sessions get a much longer idle window. A 45 second timeout suits a
// tablet that is used for a single learner test, but it would revoke an
// administrator's session token while they were reading the dashboard. The
// admin session is what authorises the admin-facing API, so it has to stay
// alive for a working session.
const ADMIN_SESSION_TIMEOUT_SECONDS = 30 * 60; // 30 minutes

setInterval(async () => {
    try {
        const result = await db.query(`
            UPDATE active_sessions
            SET is_online = false,
                updated_at = CURRENT_TIMESTAMP
            WHERE is_online = true
            AND (
                (device_type = 'admin'
                    AND last_seen < CURRENT_TIMESTAMP - INTERVAL '${ADMIN_SESSION_TIMEOUT_SECONDS} seconds')
                OR
                (COALESCE(device_type, '') <> 'admin'
                    AND last_seen < CURRENT_TIMESTAMP - INTERVAL '${SESSION_TIMEOUT_SECONDS} seconds')
            )
            RETURNING username, device_id, device_type
        `);

        if (result.rows.length > 0) {
            logger.info(`Marked ${result.rows.length} session(s) as offline due to timeout`);
            result.rows.forEach(row => {
                logger.debug(`Session timeout: ${row.username} on ${row.device_type} device ${row.device_id}`);
            });
        }
    } catch (error) {
        logger.error('Error in session cleanup job:', error);
    }
}, SESSION_CLEANUP_INTERVAL);

logger.info(`Session cleanup job started - marking learner sessions offline after ${SESSION_TIMEOUT_SECONDS} seconds `
    + `and admin sessions after ${ADMIN_SESSION_TIMEOUT_SECONDS} seconds of inactivity`);
