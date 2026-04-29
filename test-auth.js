const http = require('http');

const BASE_URL = 'http://localhost:3003/api/auth';

function makeRequest(path, method = 'GET', data = null) {
    return new Promise((resolve, reject) => {
        const options = {
            hostname: 'localhost',
            port: 3003,
            path: `/api/auth${path}`,
            method: method,
            headers: {
                'Content-Type': 'application/json',
            }
        };

        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => {
                body += chunk;
            });
            res.on('end', () => {
                try {
                    const jsonData = JSON.parse(body);
                    resolve({ status: res.statusCode, data: jsonData });
                } catch (error) {
                    resolve({ status: res.statusCode, data: body });
                }
            });
        });

        req.on('error', (error) => {
            reject(error);
        });

        if (data) {
            req.write(JSON.stringify(data));
        }
        req.end();
    });
}

async function testAuthentication() {
    console.log('Testing Authentication System...\n');

    // Test 1: Health check
    try {
        const healthResponse = await makeRequest('/health');
        console.log('✅ Health Check:', healthResponse.data);
    } catch (error) {
        console.log('❌ Health Check Failed:', error.message);
    }

    // Test 2: Register a test user
    const testUser = {
        username: 'testuser',
        password: 'testpass123',
        full_name: 'Test User',
        date_of_birth: '1990-01-01',
        email: 'test@example.com'
    };

    try {
        const registerResponse = await makeRequest('/register', 'POST', testUser);
        console.log('✅ Registration:', registerResponse.data);
    } catch (error) {
        console.log('❌ Registration Failed:', error.message);
    }

    // Test 3: Login with correct credentials
    try {
        const loginResponse = await makeRequest('/authenticate', 'POST', {
            username: testUser.username,
            password: testUser.password
        });
        console.log('✅ Login Success:', {
            status: loginResponse.data.status,
            message: loginResponse.data.message,
            user: loginResponse.data.user ? {
                learner_id: loginResponse.data.user.learner_id,
                username: loginResponse.data.user.username,
                full_name: loginResponse.data.user.full_name,
                email: loginResponse.data.user.email
            } : null
        });
    } catch (error) {
        console.log('❌ Login Failed:', error.message);
    }

    // Test 4: Login with wrong password
    try {
        const wrongLoginResponse = await makeRequest('/authenticate', 'POST', {
            username: testUser.username,
            password: 'wrongpassword'
        });
        console.log('✅ Wrong Password Test:', wrongLoginResponse.data);
    } catch (error) {
        console.log('❌ Wrong Password Test Failed:', error.message);
    }

    // Test 5: Username verification
    try {
        const verifyResponse = await makeRequest(`/verify/${testUser.username}`);
        console.log('✅ Username Verification:', verifyResponse.data);
    } catch (error) {
        console.log('❌ Username Verification Failed:', error.message);
    }

    console.log('\n🎉 Authentication tests completed!');
}

// Run the tests
testAuthentication().catch(console.error); 