const http = require('http');

const options = {
    hostname: '10.143.251.229',
    port: 3003,
    path: '/api/questions/signs?count=1',
    method: 'GET'
};

const req = http.request(options, (res) => {
    console.log(`STATUS: ${res.statusCode}`);
    console.log(`HEADERS: ${JSON.stringify(res.headers)}`);
    
    let data = '';
    res.on('data', (chunk) => {
        data += chunk;
    });
    
    res.on('end', () => {
        console.log('Response (first 500 chars):');
        console.log(data.substring(0, 500));
        
        // Try to parse and check image_url
        try {
            const parsed = JSON.parse(data);
            if (parsed.data && parsed.data.length > 0) {
                console.log('\nFirst question image_url:', parsed.data[0].image_url);
                console.log('First question has_image:', parsed.data[0].has_image);
            }
        } catch (e) {
            console.log('JSON parse error:', e.message);
        }
    });
});

req.on('error', (e) => {
    console.error(`problem with request: ${e.message}`);
});

req.end();
