# Troubleshooting Guide - Authentication Connection Issues

## Current Issue
The admin app is showing timeout errors when trying to connect to the server for authentication.

## Server Status
✅ **Server is running correctly on port 3003**
- Tested with: `curl http://localhost:3003/api/learners/count`
- Response: `{"count":72}` ✅

✅ **Authentication endpoint is working**
- Tested with: `POST http://localhost:3003/api/auth/login`
- Response: `{"success":true,"message":"Admin login successful","authenticated":true,"user":{"username":"admin","role":"admin"}}` ✅

## Admin App Configuration
✅ **Proxy configuration updated**
- Admin app runs on port 3001
- Proxy configured to forward `/api` requests to `http://localhost:3003`
- Timeout increased to 30 seconds

## Troubleshooting Steps

### 1. Verify Server is Running
```bash
# Check if server is running
curl http://localhost:3003/api/learners/count

# Expected response: {"count":72}
```

### 2. Test Authentication Endpoint
```bash
# Test admin login
Invoke-WebRequest -Uri "http://localhost:3003/api/auth/login" -Method POST -Headers @{"Content-Type"="application/json"} -Body '{"username":"admin","password":"admin123"}'

# Expected response: {"success":true,"message":"Admin login successful","authenticated":true,"user":{"username":"admin","role":"admin"}}
```

### 3. Check Admin App
- Admin app should be running on http://localhost:3001
- Login page should be accessible at http://localhost:3001/login
- Default credentials: `admin` / `admin123`

### 4. Browser Console Debugging
- Open browser developer tools (F12)
- Check Console tab for error messages
- Check Network tab to see if requests are being made
- Look for any CORS or proxy errors

### 5. Restart Services
```bash
# Stop and restart server
# In server directory:
node server.js

# Stop and restart admin app
# In admin-app directory:
npm run dev
```

## Common Issues and Solutions

### Issue 1: "timeout of 10000ms exceeded"
**Cause:** Network connection timeout
**Solution:** 
- Increased timeout to 30 seconds in api.js
- Added fallback to fetch API in Login.jsx
- Verify server is running on correct port

### Issue 2: "Network Error" or "Connection Refused"
**Cause:** Server not running or wrong port
**Solution:**
- Verify server is running: `node server.js`
- Check server logs for startup messages
- Confirm server is listening on port 3003

### Issue 3: "CORS Error"
**Cause:** Cross-origin request blocked
**Solution:**
- CORS is enabled in server.js
- Proxy configuration should handle this
- Check if vite proxy is working correctly

### Issue 4: "404 Not Found"
**Cause:** Wrong endpoint or server not running
**Solution:**
- Verify endpoint exists: `/api/auth/login`
- Check server routes are loaded correctly
- Confirm server is responding to other endpoints

## Debug Information Added

### Enhanced Login Component
- Added console logging for debugging
- Added fallback from axios to fetch API
- Improved error messages
- Added connection test logging

### API Configuration
- Increased timeout to 30 seconds
- Removed token handling complexity
- Simplified request interceptor

## Test the Fix

1. **Open browser developer tools (F12)**
2. **Go to Console tab**
3. **Navigate to http://localhost:3001/login**
4. **Enter credentials: admin / admin123**
5. **Click Login**
6. **Check console for debug messages:**
   - "Attempting login with credentials: {username: 'admin', password: 'admin123'}"
   - "Login response: {data: {success: true, ...}}"
   - Any error messages

## Expected Flow
1. User enters credentials
2. Admin app sends POST request to `/api/auth/login`
3. Vite proxy forwards request to `http://localhost:3003/api/auth/login`
4. Server validates credentials
5. Server returns success response
6. Admin app stores authentication flag
7. User is redirected to dashboard

## If Still Not Working

### Check Network Tab
1. Open developer tools
2. Go to Network tab
3. Try to login
4. Look for the `/api/auth/login` request
5. Check if it shows:
   - Status: 200 (success) or error code
   - Response: JSON with success/error message
   - Timing: Should be fast (< 1 second)

### Manual Test
1. Open new browser tab
2. Go to http://localhost:3001/api/auth/login
3. Should show server response (not 404)
4. If 404, proxy is not working
5. If connection refused, server is not running

## Success Indicators
- ✅ Server responds to health check
- ✅ Authentication endpoint returns success
- ✅ Admin app loads without errors
- ✅ Login form submits successfully
- ✅ User redirected to dashboard after login
