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

async function testMosaLogin() {
    console.log('Testing mosa user login...\n');

    // Test login with mosa user
    try {
        const loginResponse = await makeRequest('/authenticate', 'POST', {
            username: 'mosa',
            password: 'mosa123'
        });
        console.log('✅ Mosa Login Test:', loginResponse.data);
        
        if (loginResponse.data.status === 'success') {
            console.log('✅ Login successful!');
            console.log('User data:', loginResponse.data.user);
        } else {
            console.log('❌ Login failed:', loginResponse.data.message);
        }
    } catch (error) {
        console.log('❌ Login test failed:', error.message);
    }
}

// Run the test
testMosaLogin().catch(console.error); 