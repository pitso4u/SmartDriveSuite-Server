# Network & Server Configuration Guide

## Overview

The admin app now features **automatic server discovery** to handle dynamic IP address changes on your local network. The server IP is no longer hardcoded, making the application more flexible and resilient to network changes.

## Features

### 1. Automatic Server Discovery
- **Intelligent Scanning**: Automatically scans common IP addresses in your subnet to find the server
- **Fast Detection**: Tests multiple IPs concurrently for quick discovery
- **Cached Results**: Stores the discovered IP in localStorage for faster subsequent connections

### 2. Manual IP Configuration
- **Fallback Option**: Manually enter the server IP if auto-discovery fails
- **IP Validation**: Validates IP address format before testing
- **Connection Testing**: Tests connectivity before accepting the IP

### 3. Persistent Configuration
- **localStorage**: Saves the server IP configuration across sessions
- **Automatic Reconnection**: Uses the saved IP on subsequent logins
- **Easy Updates**: Change the server IP from the Settings page

## How to Use

### First Time Setup (Login Page)

1. **Automatic Discovery** (Recommended)
   - Open the admin app login page
   - Click the "Auto-Discover Server" button
   - Wait while the system scans your network (typically 10-20 seconds)
   - Once found, the server IP is saved automatically
   - Proceed to login with your credentials

2. **Manual Entry** (Fallback)
   - If auto-discovery fails or you know the server IP
   - Enter the server IP address (e.g., `192.168.0.153`)
   - Click "Test" to verify connectivity
   - Once verified, proceed to login

### Changing Server IP (Settings Page)

1. Navigate to **Settings** → **Network & Server** tab
2. View the current server configuration
3. Use "Auto-Discover Server" to find a new IP or enter manually
4. The app will reload after successful configuration

## Technical Details

### How Auto-Discovery Works

1. **Client IP Detection**: Determines your device's IP to identify the subnet
2. **Common IP Scanning**: Tests common IP addresses in the 192.168.0.x range
3. **Priority Testing**: Tests most likely IPs first (152, 153, 100-155, 200-201)
4. **Connectivity Verification**: Sends a test request to verify server availability
5. **Automatic Caching**: Stores the working IP in localStorage

### Configuration Files

#### `src/utils/serverDiscovery.js`
Core utility for server discovery and IP management:
- `discoverServer()`: Scans network for the server
- `testSpecificIP(ip)`: Tests a specific IP address
- `getStoredServerIP()`: Retrieves saved IP from storage
- `setStoredServerIP(ip)`: Saves IP to storage
- `getAPIBaseURL()`: Returns the current API base URL

#### `src/components/ServerConfig.jsx`
React component providing the UI for server configuration:
- Auto-discovery button with progress indicator
- Manual IP entry field
- Connection testing
- Current server status display

#### `src/lib/api.js`
Updated to use dynamic server URLs:
- `getAPIBaseURL()`: Gets the dynamic base URL
- `refreshAPIInstance()`: Recreates axios instance with new server IP
- Automatic fallback to proxy in development mode

### Environment Variables (Development)

For development, you can optionally set the server IP via environment variable:

```bash
# .env file
VITE_SERVER_IP=192.168.0.153
```

This sets the Vite proxy target during development. However, **the app will still use runtime auto-discovery for API calls**.

### Network Requirements

- **Server Port**: 3003 (default)
- **Admin App Port**: 3001 (development)
- **Network Type**: Local network (192.168.x.x)
- **Connectivity**: Direct HTTP access to server required
- **CORS**: Server must allow cross-origin requests from admin app

## Troubleshooting

### Auto-Discovery Fails

**Problem**: "Server not found" message after auto-discovery

**Solutions**:
1. Ensure the server is running and accessible
2. Check if the server is on the same subnet (192.168.0.x)
3. Verify firewall settings allow connections on port 3003
4. Try manual entry with the known server IP
5. Check if server is on a different subnet (e.g., 192.168.1.x)

### Connection Errors After Configuration

**Problem**: Cannot connect after configuring server IP

**Solutions**:
1. Go to Settings → Network & Server
2. Click "Change" to reconfigure
3. Use "Auto-Discover Server" again
4. Clear browser cache and localStorage
5. Check network connectivity

### Server IP Changed

**Problem**: Server moved to a new IP address

**Solutions**:
1. **Automatic**: Run auto-discovery again from Login or Settings
2. **Manual**: Enter new IP in the configuration panel
3. The app will automatically use the new IP after configuration

### Development Proxy Issues

**Problem**: Vite proxy not working in development

**Solutions**:
1. Set `VITE_SERVER_IP` environment variable
2. Restart the development server
3. Check vite.config.js proxy configuration
4. Use the runtime server discovery as fallback

## API Integration

### Using the API Client

The API client automatically uses the configured server IP:

```javascript
import { endpoints } from '../lib/api';

// API calls automatically use the configured server IP
const response = await endpoints.learners.getAll();
```

### Refreshing API Instance

After changing the server IP programmatically:

```javascript
import { refreshAPIInstance } from '../lib/api';

// After updating server IP
setStoredServerIP('192.168.0.154');
refreshAPIInstance();
```

## Security Considerations

1. **Local Network Only**: This feature is designed for local network use
2. **No Authentication Required**: Server discovery doesn't require credentials
3. **HTTP Protocol**: Uses HTTP (not HTTPS) for local network
4. **IP Validation**: Validates IP format to prevent injection attacks
5. **Timeout Protection**: Connection attempts timeout after 2 seconds

## Best Practices

1. ✅ **Use Auto-Discovery**: Let the system find the server automatically
2. ✅ **Test Connection**: Always test before saving manual IPs
3. ✅ **Keep Server Running**: Ensure server is accessible during discovery
4. ✅ **Document Server IP**: Note the server IP for manual entry if needed
5. ⚠️ **Avoid Hardcoding**: Don't hardcode IPs in the application code

## Future Enhancements

- [ ] Support for HTTPS connections
- [ ] Multiple server configurations
- [ ] Server health monitoring
- [ ] Automatic failover to backup servers
- [ ] Network diagnostics tools
- [ ] Support for custom ports
- [ ] DNS-based server discovery

## Support

If you encounter issues with server discovery:

1. Check the browser console for detailed error messages
2. Verify network connectivity using ping or network tools
3. Ensure the server is running on port 3003
4. Check server logs for connection attempts
5. Try accessing the server directly via browser: `http://SERVER_IP:3003/api`

---

**Last Updated**: October 2025  
**Version**: 1.0.0


