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

async function createMosaUser() {
    console.log('Creating mosa user for JavaFX client...\n');

    const mosaUser = {
        username: 'mosa',
        password: 'mosa123',
        full_name: 'Mosa User',
        date_of_birth: '1990-01-01',
        email: 'mosa@example.com'
    };

    try {
        const registerResponse = await makeRequest('/register', 'POST', mosaUser);
        console.log('✅ Mosa User Registration:', registerResponse.data);
        
        if (registerResponse.status === 201) {
            console.log('✅ Mosa user created successfully!');
            console.log('Username: mosa');
            console.log('Password: mosa123');
            console.log('\nYou can now login with these credentials in the JavaFX client.');
        } else {
            console.log('❌ Failed to create mosa user:', registerResponse.data);
        }
    } catch (error) {
        console.log('❌ Error creating mosa user:', error.message);
    }
}

// Run the script
createMosaUser().catch(console.error); 