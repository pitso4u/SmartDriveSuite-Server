const dgram = require('dgram');

// Create UDP socket to listen for broadcasts
const socket = dgram.createSocket('udp4');

socket.on('message', (msg, rinfo) => {
    console.log(`Received broadcast from ${rinfo.address}:${rinfo.port}`);
    console.log(`Message: ${msg.toString()}`);
    console.log('---');
});

socket.on('error', (err) => {
    console.log(`Socket error: ${err}`);
    socket.close();
});

socket.bind(45000, () => {
    console.log('Listening for server broadcasts on port 45000...');
    console.log('Server should be broadcasting to 10.143.251.255:45000');
    console.log('Waiting for broadcasts... (Press Ctrl+C to stop)');
});
