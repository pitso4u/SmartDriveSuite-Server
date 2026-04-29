# How to Start the Admin App

## Quick Start (PowerShell)

### Option 1: Use the Start Script (Easiest)
```powershell
.\start-dev.ps1
```

### Option 2: Manual Command
```powershell
$env:VITE_SERVER_IP = "192.168.10.105"; npm run dev
```

### Option 3: Create .env file
Create a file named `.env` in the admin-app directory with:
```
VITE_SERVER_IP=192.168.10.105
```

Then run:
```powershell
npm run dev
```

## When Server IP Changes

### Update the IP in start-dev.ps1
1. Open `start-dev.ps1`
2. Change the IP on line 4 to your new server IP
3. Save and run the script

### Or Use Auto-Discovery
The auto-discovery feature will find the server automatically when you:
1. Open the login page
2. Click "Auto-Discover Server"
3. The runtime will bypass the Vite proxy and connect directly

## Current Server IP

Your server is currently running on: **`192.168.10.105`**

Check your server logs for the line:
```
{"level":"info","message":"Server IP addresses: 192.168.10.105"}
```

## Troubleshooting

### Proxy Timeout Errors
If you see proxy timeout errors, the Vite proxy is using the wrong IP.

**Solution:**
- Stop the dev server (Ctrl+C)
- Update the IP in `start-dev.ps1` or use the manual command
- Restart with `.\start-dev.ps1`

### Auto-Discovery Not Finding Server
If auto-discovery doesn't work:
- Verify server is running: Check for "Server is running on port 3003"
- Check the server IP in logs
- Use manual IP entry on the login page
- Make sure you're on the same network

---

**Pro Tip:** The auto-discovery scans these subnets automatically:
- 192.168.10.x ← Your current subnet!
- 192.168.35.x
- 192.168.0.x
- 192.168.1.x  
- 192.168.79.x
- 192.168.100.x

Plus it detects your current subnet automatically!

