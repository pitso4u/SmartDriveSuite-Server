# Tablet Number Configuration Implementation

## Overview
Device IDs have been simplified from UUIDs to readable names like "tablet 1", "tablet 2" for clients and "tablet admin 1", "tablet admin 2" for admin devices. Users can now configure the tablet number directly in the Server Configuration screen.

## Changes Made

### 1. **Client App (BakubungLearnersTest)**

#### ConfigUtils.java
- Updated `getDeviceId()` to generate "tablet 1", "tablet 2", etc.
- Added `setDeviceId()` method for manual configuration
- Device ID is stored persistently in SharedPreferences

#### ServerConfigActivity.java
- Added tablet number input field
- Extracts current tablet number from existing device ID
- Saves tablet number when server IP is saved
- Validates tablet number (must be > 0)

#### activity_server_config.xml
- Added "Tablet Number" input field
- Number input type for validation
- Clear labeling

### 2. **Admin App (BakubungLearnersAdminApp)**

#### ConfigUtils.java
- Updated `getDeviceId()` to generate "tablet admin 1", "tablet admin 2", etc.
- Added `setDeviceId()` method for manual configuration
- Device ID is stored persistently in EncryptedSharedPreferences

#### ServerConfigActivity.java
- Added admin tablet number input field
- Extracts current tablet number from existing device ID
- Saves tablet number when server IP is saved
- Validates tablet number (must be > 0)

#### activity_server_config.xml
- Added "Admin Tablet Number" input field
- Number input type for validation
- Clear labeling

### 3. **Web Admin App (admin-app)**

#### deviceId.js
- Updated `getDeviceId()` to generate "tablet admin 1", "tablet admin 2", etc.
- Added `setDeviceId()` method for manual configuration
- Device ID is stored in localStorage

#### ServerConfig.jsx
- Added "Admin Tablet Number" input field
- Shows current device ID
- Saves tablet number automatically when changed
- Available in both "connected" and "configuration" states

## How It Works

### Auto-Generation (Default)
1. First time: Device gets "tablet 1" (or "tablet admin 1")
2. Each new device auto-increments: "tablet 2", "tablet 3", etc.
3. Device ID is stored persistently

### Manual Configuration
1. Open "Configure Server IP" screen
2. Enter desired tablet number (e.g., "5" for tablet 5)
3. Save configuration
4. Device ID becomes "tablet 5" (or "tablet admin 5" for admin)

### Device ID Format
- **Client tablets**: `"tablet 1"`, `"tablet 2"`, `"tablet 15"`, etc.
- **Admin tablets**: `"tablet admin 1"`, `"tablet admin 2"`, `"tablet admin 5"`, etc.

## Usage

### Setting Tablet Number
1. Open the app
2. Go to "Configure Server IP" (usually accessible from login screen)
3. Enter the tablet number in the "Tablet Number" field
4. Save the configuration
5. The device ID will be updated immediately

### Viewing Current Device ID
- **Android**: Check logs or Active Users screen
- **Web**: Shown in Server Configuration screen below the tablet number field

## Benefits

1. **Readable IDs**: Easy to identify which tablet is which
2. **Manual Control**: Set specific numbers for specific tablets
3. **Persistent**: Device ID remains the same across app restarts
4. **Consistent**: Same format across all apps
5. **Admin Identification**: Easy to distinguish admin tablets from client tablets

## Example Device IDs in Active Users Screen

- `tablet 1` - First client tablet
- `tablet 2` - Second client tablet
- `tablet 15` - Fifteenth client tablet
- `tablet admin 1` - First admin tablet
- `tablet admin 2` - Second admin tablet
- `tablet admin 5` - Fifth admin tablet

## Notes

- Tablet numbers must be greater than 0
- If no number is configured, auto-incrementing will continue
- Changing the tablet number updates the device ID immediately
- The device ID is used for session tracking and appears in the Active Users screen

