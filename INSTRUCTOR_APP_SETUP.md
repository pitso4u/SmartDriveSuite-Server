# SmartDriveSuite Instructor Mobile App Setup Guide

This guide will help you set up the Instructor Mobile App Android project on multiple servers/computers.

## Prerequisites

- Windows 10/11 or Windows Server
- PowerShell 5.1 or later
- Java JDK 11 or later installed
- Android SDK installed (or Android Studio)

## Quick Setup

1. **Run the setup script:**
   ```powershell
   .\setup-instructor-app.ps1
   ```

2. **Complete the Gradle Wrapper Setup:**
   
   You need to download the `gradle-wrapper.jar` file. You have two options:

   **Option A: Download manually**
   - Download from: https://raw.githubusercontent.com/gradle/gradle/master/gradle/wrapper/gradle-wrapper.jar
   - Place it in: `instructorMobiApp/gradle/wrapper/gradle-wrapper.jar`

   **Option B: Use Gradle wrapper command (if you have Gradle installed globally)**
   ```powershell
   cd instructorMobiApp
   gradle wrapper
   ```

3. **Copy your source files:**
   - Copy all `.java` files to: `instructorMobiApp/app/src/main/java/com/drivingschool/instructor/`
   - Copy `AndroidManifest.xml` to: `instructorMobiApp/app/src/main/`
   - Copy resource files (res folder) to: `instructorMobiApp/app/src/main/`

## What the Setup Script Does

The `setup-instructor-app.ps1` script creates:

- **Gradle Configuration Files:**
  - `build.gradle` (root)
  - `app/build.gradle` (app module)
  - `settings.gradle`
  - `gradle.properties`
  - `gradle/wrapper/gradle-wrapper.properties`
  - `gradlew.bat`

- **Directory Structure:**
  ```
  instructorMobiApp/
  ├── build.gradle
  ├── settings.gradle
  ├── gradle.properties
  ├── gradlew.bat
  ├── gradle/
  │   └── wrapper/
  │       └── gradle-wrapper.properties
  └── app/
      ├── build.gradle
      └── src/
          └── main/
              ├── AndroidManifest.xml
              └── java/
                  └── com/
                      └── drivingschool/
                          └── instructor/
                              ├── database/
                              ├── model/
                              ├── network/
                              ├── ui/
                              ├── service/
                              ├── utils/
                              └── worker/
  ```

## Configuration Details

### Gradle Version
- **Gradle:** 8.3
- **Android Gradle Plugin:** 8.1.4

### Key Dependencies
- AndroidX libraries (AppCompat, Material, RecyclerView, etc.)
- Room Database for local SQLite storage
- Retrofit & OkHttp for networking
- ZXing for QR code scanning
- CameraX for camera functionality
- Firebase Cloud Messaging
- Glide for image loading
- WorkManager for background sync

### Build Configuration
- **Namespace:** `com.drivingschool.instructor`
- **Compile SDK:** 34
- **Min SDK:** 24
- **Target SDK:** 34
- **Java Version:** 11
- **ViewBinding:** Enabled

## Building the Project

After setup, build the project:

```powershell
cd instructorMobiApp
.\gradlew.bat clean
.\gradlew.bat build
```

For debug APK:
```powershell
.\gradlew.bat assembleDebug
```

For release APK:
```powershell
.\gradlew.bat assembleRelease
```

## Setting Up on Multiple Servers

To replicate this setup on different servers:

1. **Copy the setup script** (`setup-instructor-app.ps1`) to the new server
2. **Run the setup script** on each server
3. **Copy your source code files** to each server
4. **Complete the gradle-wrapper.jar setup** on each server
5. **Build and verify** on each server

## Troubleshooting

### Issue: "Cannot resolve external dependency"

**Solution:** Ensure repositories are properly configured in both `build.gradle` and `settings.gradle`. The setup script handles this automatically.

### Issue: "Gradle wrapper jar not found"

**Solution:** Download `gradle-wrapper.jar` and place it in `instructorMobiApp/gradle/wrapper/`

### Issue: "Java home not set"

**Solution:** 
- Install JDK 11 or later
- Set `JAVA_HOME` environment variable to your JDK installation directory
- Add `%JAVA_HOME%\bin` to your PATH

### Issue: "Could not resolve all dependencies"

**Solution:**
- Ensure internet connection for first build
- Gradle will download all dependencies automatically
- Check your firewall/proxy settings

## File Locations

### Configuration Files
- Root `build.gradle`: `instructorMobiApp/build.gradle`
- App `build.gradle`: `instructorMobiApp/app/build.gradle`
- Gradle settings: `instructorMobiApp/settings.gradle`
- Gradle properties: `instructorMobiApp/gradle.properties`

### Source Files
- Java source: `instructorMobiApp/app/src/main/java/com/drivingschool/instructor/`
- Manifest: `instructorMobiApp/app/src/main/AndroidManifest.xml`
- Resources: `instructorMobiApp/app/src/main/res/`

### Build Output
- Debug APK: `instructorMobiApp/app/build/outputs/apk/debug/`
- Release APK: `instructorMobiApp/app/build/outputs/apk/release/`

## Additional Notes

- The setup script is idempotent - you can run it multiple times safely
- The script creates directory structure but does NOT overwrite existing source files
- Always test the build on each server after setup
- Keep the Gradle wrapper JAR file in version control for consistency

## Support

For issues or questions, contact the SmartDriveSuite development team.

