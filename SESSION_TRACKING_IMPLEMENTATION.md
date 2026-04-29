# Session Tracking Implementation Summary

This document describes the implementation of user session tracking across the server, client app, and admin app.

## Overview

The system now tracks:
- Which users are currently connected
- From which device/tablet (unique deviceId)
- Device type (client tablet or admin app)
- Login time and last seen timestamp
- Online/offline status

## Server Implementation

### Database

**Table: `active_sessions`**
- `id` (UUID) - Primary key
- `username` (VARCHAR) - User's username
- `device_id` (VARCHAR) - Unique device identifier
- `device_type` (VARCHAR) - Either 'client' or 'admin'
- `login_time` (TIMESTAMP) - When user logged in
- `last_seen` (TIMESTAMP) - Last heartbeat ping
- `is_online` (BOOLEAN) - Current online status
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

**Migration:**
Run `node migrations/run_active_sessions_migration.js` to create the table.

### API Endpoints

1. **POST /api/auth/login** (Admin login)
   - Accepts: `username`, `password`, `deviceId` (optional)
   - Tracks session if deviceId is provided

2. **POST /api/learners/authenticate** (Client login)
   - Accepts: `username`, `password`, `deviceId` (optional)
   - Tracks session if deviceId is provided

3. **GET /api/sessions/active**
   - Returns list of all active sessions
   - Response format:
     ```json
     {
       "success": true,
       "data": [
         {
           "username": "user123",
           "deviceId": "uuid-here",
           "deviceType": "client",
           "loginTime": "2024-01-01T12:00:00.000Z",
           "lastSeen": "2024-01-01T12:15:00.000Z",
           "isOnline": true
         }
       ],
       "count": 1,
       "onlineCount": 1
     }
     ```

4. **POST /api/sessions/ping**
   - Heartbeat endpoint
   - Accepts: `username`, `deviceId`
   - Updates `last_seen` timestamp and sets `is_online = true`

5. **POST /api/sessions/logout**
   - Marks session as offline
   - Accepts: `username`, `deviceId`

### Background Job

A background job runs every 60 seconds to mark sessions as offline if `last_seen` is older than 45 seconds.

## Client App (BakubungLearnersTest)

### Device ID Generation

- Device ID is generated on first run using UUID
- Stored persistently in SharedPreferences
- Retrieved via `ConfigUtils.getDeviceId(context)`

### Login Integration

- Login request now includes `deviceId` parameter
- Modified `UserService.authenticateUser()` to accept deviceId

### Heartbeat

- Heartbeat timer runs every 15 seconds in `DashboardActivity`
- Sends ping to `/api/sessions/ping` with username and deviceId
- Automatically starts on activity creation and stops on destroy

## Admin App (BakubungLearnersAdminApp)

### Device ID Generation

- Same as client app - UUID-based, persisted in SharedPreferences
- Retrieved via `ConfigUtils.getDeviceId(context)`

### Login Integration

- Login request includes `deviceId` parameter
- Modified `UserService.authenticateUser()` to accept deviceId

### Active Users Screen

**New Activity: `ActiveUsersActivity`**
- Displays all active sessions in a RecyclerView
- Shows:
  - Username
  - Device ID
  - Device Type (client/admin)
  - Login Time
  - Last Seen
  - Online/Offline Status (color-coded)
- Auto-refreshes every 10 seconds
- Accessible from Dashboard via "Active Users & Devices" button

**New Adapter: `ActiveUsersAdapter`**
- Formats and displays session data
- Color-codes online (green) vs offline (gray) status

## Testing

1. **Run Database Migration:**
   ```bash
   node migrations/run_active_sessions_migration.js
   ```

2. **Test Client Login:**
   - Login from a tablet app
   - Check that session appears in active_sessions table
   - Verify heartbeat is being sent

3. **Test Admin Login:**
   - Login from admin app
   - Check that session appears with device_type = 'admin'

4. **Test Active Users Screen:**
   - Open Active Users screen from Dashboard
   - Verify all connected users appear
   - Check that online/offline status updates correctly
   - Verify auto-refresh works

## Notes

- Device IDs are UUID-based and unique per device
- Sessions are automatically marked offline after 45 seconds of inactivity
- The system supports multiple sessions per user (different devices)
- Heartbeat interval: 15 seconds (client app)
- Auto-refresh interval: 10 seconds (admin app)
- Session cleanup interval: 60 seconds (server)

