const http = require('http');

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

async function testSimpleAuth() {
    console.log('Testing Simple Authentication...\n');

    // Test 1: Health check
    try {
        const healthResponse = await makeRequest('/health');
        console.log('✅ Health Check:', healthResponse.data);
    } catch (error) {
        console.log('❌ Health Check Failed:', error.message);
    }

    // Test 2: Login with existing user
    try {
        const loginResponse = await makeRequest('/authenticate', 'POST', {
            username: 'testuser',
            password: 'testpass123'
        });
        console.log('✅ Login Test:', loginResponse.data);
    } catch (error) {
        console.log('❌ Login Failed:', error.message);
    }

    console.log('\n🎉 Simple authentication test completed!');
}

// Run the tests
testSimpleAuth().catch(console.error); 