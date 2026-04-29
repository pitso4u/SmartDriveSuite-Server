# 📱 Android Emulator Testing Guide

**Testing the Instructor Tablet App on Android Studio Emulator**

---

## 📋 Prerequisites

### 1. Install Android Studio

If you haven't installed Android Studio yet:

1. Download from: https://developer.android.com/studio
2. Install with default settings
3. Open Android Studio and complete the setup wizard
4. Install Android SDK (will prompt during setup)

### 2. Install Required SDK Components

In Android Studio:
1. Go to **Tools → SDK Manager**
2. Install:
   - ✅ Android SDK Platform 34 (Android 14)
   - ✅ Android SDK Platform 33 (Android 13)
   - ✅ Android SDK Build-Tools 34.0.0
3. Go to **SDK Tools** tab and install:
   - ✅ Android SDK Command-line Tools
   - ✅ Android Emulator
   - ✅ Android SDK Platform-Tools

### 3. Set Environment Variables (Windows)

Add to System Environment Variables:

```
ANDROID_HOME = C:\Users\soets\AppData\Local\Android\Sdk
```

Add to PATH:
```
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\emulator
%ANDROID_HOME%\tools
%ANDROID_HOME%\tools\bin
```

---

## 📱 Create Android Emulator (Tablet)

### Step 1: Open AVD Manager

1. Open Android Studio
2. Click **Tools → Device Manager** (or **AVD Manager**)
3. Click **Create Device**

### Step 2: Select Tablet Hardware

1. Category: **Tablet**
2. Select: **Pixel Tablet** (10.95" display, landscape optimized)
   - Or: **Nexus 9** (8.9" tablet)
   - Or: **Medium Tablet** (7" landscape)
3. Click **Next**

### Step 3: Select System Image

1. **Recommended:** 
   - Release Name: **Tiramisu** (API Level 33, Android 13)
   - Target: **Android 13.0 (Google APIs)**
   - ABI: **x86_64**
2. Click **Download** if needed
3. Click **Next**

### Step 4: Configure AVD

1. **AVD Name:** `SmartDrive_Tablet`
2. **Startup Orientation:** Landscape
3. **Advanced Settings:**
   - RAM: 4096 MB (minimum)
   - Internal Storage: 2048 MB
   - SD Card: 512 MB (optional)
   - Enable Hardware Keyboard ✅
4. Click **Finish**

---

## 🚀 Running the App

### Method 1: Using Expo (Recommended)

#### Step 1: Start the Emulator

In Android Studio:
1. Open **Device Manager**
2. Click ▶️ (Play) next to **SmartDrive_Tablet**
3. Wait for emulator to fully boot (~2 minutes first time)

#### Step 2: Start Expo Development Server

```bash
cd InstructorApp
npm install  # If not done already
npm start
```

#### Step 3: Run on Emulator

Once Expo Dev Server starts, press:
```
a - Run on Android emulator
```

Or in a new terminal:
```bash
npm run android
```

**First time setup:** Expo will install Expo Go on the emulator automatically.

### Method 2: Build and Install APK

#### Build Development APK

```bash
# Install EAS CLI (if not installed)
npm install -g eas-cli

# Login to Expo (create account if needed)
eas login

# Build development APK
eas build --platform android --profile development --local
```

#### Install on Emulator

```bash
adb install path/to/your-app.apk
```

---

## ✅ Quick Start Commands

### Start Everything (PowerShell)

```powershell
# Terminal 1: Start Backend Server
cd ..\Server
npm start

# Terminal 2: Start Emulator and Expo
cd ..\InstructorApp
# Start emulator manually from Android Studio, then:
npm start
# Press 'a' when ready
```

### Check ADB Connection

```bash
# List connected devices
adb devices

# Should show something like:
# emulator-5554   device
```

### Common ADB Commands

```bash
# Restart ADB server
adb kill-server
adb start-server

# Check emulator is running
adb devices

# Install app manually
adb install app.apk

# View logs
adb logcat

# Clear app data
adb shell pm clear com.smartdrive.instructor
```

---

## 🔧 Configuration for Emulator

### Update API URL for Emulator

The Android emulator uses special IP addresses:

**Edit:** `src/config/constants.js`

```javascript
export const API_BASE_URL = __DEV__ 
  ? 'http://10.0.2.2:3003/api/v1'  // 10.0.2.2 = host machine from emulator
  : 'https://api.smartdrive.com/api/v1';
```

**Note:** `10.0.2.2` is the special IP that the Android emulator uses to access the host machine's localhost.

### Test Server Connection

Once app is running on emulator:

1. Open browser in emulator
2. Navigate to: `http://10.0.2.2:3003/api/health`
3. Should see: `{"status":"healthy",...}`

---

## 🧪 Testing Checklist

### Basic Functionality
- [ ] App launches successfully
- [ ] Login screen displays correctly
- [ ] Can login with test credentials
- [ ] Home screen loads
- [ ] Navigation works

### Camera & QR (Emulator Limitations)
⚠️ **Note:** Emulator camera has limitations
- [ ] Camera permission dialog appears
- [ ] Can grant camera permission
- [ ] Camera view opens
- ❌ QR scanning won't work with emulator camera (use manual entry workaround)

### Network & Sync
- [ ] Can connect to backend server
- [ ] API calls succeed
- [ ] Data syncs to local SQLite
- [ ] Offline mode works

### UI/UX
- [ ] Landscape orientation works
- [ ] Touch interactions responsive
- [ ] Scrolling smooth
- [ ] Forms work correctly
- [ ] Keyboard appears for inputs

---

## ⚠️ Emulator Limitations

### What Doesn't Work Well on Emulator:

1. **QR Code Scanning**
   - Emulator camera can't scan real QR codes
   - Workaround: Add manual QR code input option

2. **GPS/Location**
   - Limited GPS simulation
   - Not critical for current features

3. **Performance**
   - Slower than physical device
   - May lag on older computers

4. **Push Notifications**
   - May not work reliably
   - Use physical device for testing

### What Works Great on Emulator:

✅ UI/UX testing  
✅ Navigation flows  
✅ Form validation  
✅ API integration  
✅ Database operations  
✅ Offline sync  
✅ Layout testing  

---

## 🐛 Troubleshooting

### Emulator Won't Start

**Issue:** Emulator fails to launch

**Solutions:**
1. Enable Virtualization in BIOS
   - Restart PC → Enter BIOS
   - Enable VT-x (Intel) or AMD-V (AMD)
2. Check Windows Hyper-V:
   - Turn off Hyper-V if using Intel HAXM
   - Or use Hyper-V accelerated emulator
3. Increase RAM allocation in AVD settings

### Can't Connect to Server

**Issue:** Network error when calling API

**Solutions:**
1. Use `10.0.2.2` instead of `localhost`
2. Check Windows Firewall allows port 3003
3. Verify server is running: `curl http://localhost:3003/api/health`
4. Try physical device IP instead: `http://YOUR_IP:3003/api/v1`

### Expo Won't Install on Emulator

**Issue:** Expo Go installation fails

**Solutions:**
```bash
# Clear ADB and restart
adb kill-server
adb start-server

# Manually install Expo Go APK
# Download from: https://expo.dev/go
adb install expo-go.apk
```

### App Crashes on Launch

**Issue:** App closes immediately after opening

**Solutions:**
1. Check logs: `adb logcat | grep -i error`
2. Clear app data: `adb shell pm clear com.smartdrive.instructor`
3. Reinstall: Uninstall and run `npm run android` again
4. Check Node version: Should be 16+ (`node --version`)

### Slow Performance

**Issue:** Emulator is very laggy

**Solutions:**
1. Allocate more RAM (4GB minimum)
2. Enable Graphics: Hardware - GLES 2.0
3. Use x86_64 system image (not ARM)
4. Close other applications
5. Use **Cold Boot** instead of saved state

### Metro Bundler Issues

**Issue:** Metro bundler won't start or shows errors

**Solutions:**
```bash
# Clear cache
expo start -c

# Or manually:
rm -rf node_modules
rm package-lock.json
npm install
expo start -c
```

---

## 🎯 Recommended Testing Workflow

### 1. Initial Setup (One Time)

```bash
# Create emulator in Android Studio
# Install dependencies
cd InstructorApp
npm install
```

### 2. Daily Testing

```bash
# Terminal 1: Start Backend
cd Server
npm start

# Terminal 2: Start Emulator + App
# Launch emulator from Android Studio
cd InstructorApp
npm start
# Press 'a'
```

### 3. Testing Session

1. ✅ Test login flow
2. ✅ Test vehicle selection
3. ✅ Test session creation (mock QR)
4. ✅ Test session end
5. ✅ Test offline mode (disable network in emulator)
6. ✅ Test sync when back online

---

## 📸 Camera Workaround for Testing

Since emulator QR scanning doesn't work well, add a debug option:

**Temporary Test Button in QRScannerScreen:**

```javascript
// Add this to QRScannerScreen.js for testing
{__DEV__ && (
  <Button 
    mode="contained" 
    onPress={() => handleBarCodeScanned({ 
      type: 'QR', 
      data: 'eyJsaWQiOjEsInYiOjF9' // Test QR data
    })}
  >
    Use Test QR Code
  </Button>
)}
```

---

## 🎊 Success Indicators

You'll know it's working when:

✅ Emulator boots and shows Android home screen  
✅ App installs via Expo  
✅ App launches in landscape mode  
✅ Login screen appears  
✅ Can login with test credentials  
✅ Home screen loads with data  
✅ Can navigate between screens  
✅ API calls succeed (check backend logs)  

---

## 📚 Additional Resources

- [Android Emulator Docs](https://developer.android.com/studio/run/emulator)
- [Expo Android Development](https://docs.expo.dev/workflow/android-studio-emulator/)
- [React Native Debugging](https://reactnative.dev/docs/debugging)

---

**🚀 Ready to test! Start the emulator and let's go!**

