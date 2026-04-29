# Admin App Session Tracking Implementation

This document describes the session tracking implementation for the web-based admin app.

## Overview

The admin app now tracks user sessions and displays active users/devices in real-time, similar to the Android admin app.

## Implementation Details

### Device ID Generation

**File: `src/utils/deviceId.js`**
- Generates a UUID-based device ID on first visit
- Stores device ID in localStorage (`adminAppDeviceId`)
- Persists across browser sessions
- Same device ID is used for all login sessions from the same browser

### Login Integration

**File: `src/pages/Login.jsx`**
- Retrieves device ID before login
- Includes `deviceId` in login request to `/api/auth/login`
- Server tracks the session with device type 'admin'

### API Endpoints

**File: `src/lib/api.js`**
- Added `sessions` endpoint group:
  - `getActive()` - Fetch all active sessions
  - `ping(username, deviceId)` - Send heartbeat (optional for web)
  - `logout(username, deviceId)` - Mark session as offline

### Active Users Page

**File: `src/pages/ActiveUsers.jsx`**
- Displays all active sessions in a table format
- Shows:
  - Username
  - Device ID (truncated)
  - Device Type (client/admin)
  - Login Time
  - Last Seen (relative time)
  - Online/Offline Status
- Auto-refreshes every 10 seconds
- Manual refresh button available
- Summary cards showing:
  - Online Users count
  - Total Sessions count
  - Last Refresh time

### Navigation

**File: `src/components/Layout.jsx`**
- Added "Active Users" menu item with Wifi icon
- Accessible from sidebar navigation

**File: `src/App.jsx`**
- Added route: `/active-users` → `ActiveUsers` component

### Logout Integration

**File: `src/components/Layout.jsx`**
- Updated `handleLogout()` to call `/api/sessions/logout`
- Marks session as offline on server before clearing local auth

## Features

1. **Real-time Monitoring**: Auto-refreshes every 10 seconds
2. **Visual Status Indicators**: Color-coded online/offline status
3. **Device Type Badges**: Different colors for client vs admin devices
4. **Responsive Design**: Works on desktop and mobile
5. **Summary Statistics**: Quick overview cards at the top

## Usage

1. Login to the admin app (device ID is automatically generated/stored)
2. Navigate to "Active Users" from the sidebar
3. View all connected users and their devices
4. Monitor online/offline status in real-time

## Notes

- Device ID is browser-specific (different browsers = different device IDs)
- Sessions are automatically marked offline after 45 seconds of inactivity (server-side)
- Web app doesn't send periodic heartbeats (unlike Android apps) - relies on server timeout
- If needed, heartbeat can be added using `setInterval` in a React component

