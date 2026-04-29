# PowerShell script to start the admin app with the correct server IP
# Update VITE_SERVER_IP to match your current server IP

$env:VITE_SERVER_IP = "192.168.10.105"
npm run dev

