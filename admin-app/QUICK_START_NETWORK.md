# Quick Start: Dynamic Server IP Configuration

## Problem Solved

Your server IP address changes from time to time (e.g., from 192.168.0.152 to 192.168.0.153). Instead of manually updating the code, the app now **automatically discovers** the server on your network.

## How to Use (First Time)

### Step 1: Open the Admin App
Navigate to the login page at `http://localhost:3001` (or your server address)

### Step 2: Configure Server (Automatic - Recommended)
1. You'll see a **"Server IP Configuration"** section
2. Click the **"Auto-Discover Server"** button
3. Wait 10-20 seconds while it scans your network
4. Once found, you'll see: ✅ **"Connected to Server - 192.168.0.xxx:3003"**

### Step 3: Login
- Enter your admin credentials
- Click "Sign in"
- You're in! 🎉

## Alternative: Manual Configuration

If auto-discovery doesn't work or you prefer manual entry:

1. In the "Server IP Configuration" section
2. Enter the server IP in the text field (e.g., `192.168.0.153`)
3. Click **"Test"** to verify connection
4. Once verified, proceed to login

## Changing Server IP Later

### Option 1: From Settings
1. Login to the admin app
2. Go to **Settings** (gear icon in sidebar)
3. Click **"Network & Server"** tab
4. Use "Auto-Discover Server" or enter new IP manually

### Option 2: From Login Page
1. If already on login page, just use the configuration section
2. Your previous IP is shown - you can click "Change" to reconfigure

## What Happens Behind the Scenes

1. **Auto-Discovery** scans common IPs: 152, 153, 100-155, 200-201 in your subnet
2. **Tests each IP** by sending a quick request to port 3003
3. **Saves the working IP** in browser localStorage
4. **All API calls** automatically use this saved IP

## Tips

✅ **Use Auto-Discovery First**: It's the fastest and most reliable method  
✅ **One-Time Setup**: Once configured, the IP is remembered  
✅ **Easy Updates**: When server IP changes, just run discovery again  
✅ **No Code Changes**: Never edit configuration files manually  

## Troubleshooting

### "Server not found" Error

**Try This:**
1. Make sure the server is running
2. Check you're on the same network as the server
3. Verify the server port is 3003
4. Use manual entry if you know the IP

### Can't Connect After Configuring

**Try This:**
1. Go to Settings → Network & Server
2. Click "Change" to reconfigure
3. Run auto-discovery again
4. Restart your browser if needed

### Server IP Changed Again

**Just:**
1. Run "Auto-Discover Server" again (from Login or Settings)
2. The new IP will be detected and saved automatically

## For Developers

To override the proxy during development:

```bash
# Create a .env file
VITE_SERVER_IP=192.168.0.153

# Start dev server
npm run dev
```

But remember: **The runtime auto-discovery will still work and take precedence!**

---

**Need Help?** See [NETWORK_CONFIGURATION.md](NETWORK_CONFIGURATION.md) for detailed documentation.


