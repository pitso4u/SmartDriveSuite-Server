# ⚡ Quick Start - Android Emulator

**Get the app running on Android emulator in 5 steps!**

---

## 🎯 5-Step Quick Start

### Step 1: Start Backend Server ✅

```bash
cd Server
npm start
```

**Wait for:** `Server is running on port 3003`

---

### Step 2: Update API URL for Emulator

**File:** `InstructorApp/src/config/constants.js`

**Change from:**
```javascript
export const API_BASE_URL = 'http://10.55.202.251:3003/api/v1';
```

**To:**
```javascript
export const API_BASE_URL = 'http://10.0.2.2:3003/api/v1';
```

**Why?** `10.0.2.2` is how Android emulator accesses your PC's localhost.

---

### Step 3: Launch Android Emulator

**In Android Studio:**
1. Click **Device Manager** (phone icon on right sidebar)
2. Click ▶️ next to any tablet emulator
3. Wait for Android to fully boot (1-2 minutes)

**Don't have an emulator?** See `ANDROID_EMULATOR_GUIDE.md`

---

### Step 4: Install Dependencies (First Time Only)

```bash
cd InstructorApp
npm install
```

---

### Step 5: Run the App

```bash
npm start
```

**When Expo Dev Tools opens, press:**
```
a
```

**Or run:**
```bash
npm run android
```

---

## ✅ What Should Happen

1. ⏳ Expo builds JavaScript bundle (~30 seconds)
2. ⏳ App installs on emulator (~20 seconds)
3. 🎉 App launches in landscape mode
4. 📱 Login screen appears

---

## 🧪 Test It

### Login with Test Credentials

**Username:** `test_instructor`  
**Password:** `password123`

### Expected Flow

1. ✅ Login succeeds
2. ✅ Home screen loads
3. ✅ Sees "Select Vehicle" button
4. ✅ Can navigate to Vehicle Selection

---

## 🐛 Quick Fixes

### "Cannot connect to server"

**Fix:** Make sure you changed API URL to `10.0.2.2:3003`

### "Expo won't install"

**Fix:** 
```bash
adb kill-server
adb start-server
npm run android
```

### "Metro bundler error"

**Fix:**
```bash
expo start -c
```

### "App crashes immediately"

**Fix:**
```bash
adb shell pm clear com.smartdrive.instructor
npm run android
```

---

## 📋 Full Commands Reference

### Start Everything

```powershell
# Terminal 1: Backend
cd Server
npm start

# Terminal 2: App
cd InstructorApp
npm start
# Press 'a'
```

### Check Connection

```bash
# Verify emulator is connected
adb devices

# Should show:
# emulator-5554   device
```

### View Logs

```bash
# Watch app logs
adb logcat | findstr "ReactNativeJS"
```

---

## 🎯 Success Checklist

- [ ] Backend server running (port 3003)
- [ ] Android emulator running
- [ ] API URL updated to 10.0.2.2
- [ ] Dependencies installed
- [ ] App launched with `npm run android`
- [ ] Login screen visible
- [ ] Can login successfully

---

**🎊 That's it! You're running on the emulator!**

For detailed troubleshooting, see: `ANDROID_EMULATOR_GUIDE.md`


