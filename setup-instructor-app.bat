@echo off
REM SmartDriveSuite Instructor Mobile App Setup - Windows Batch Version

echo ==================================================
echo SmartDriveSuite Instructor App Setup
echo ==================================================
echo.

REM Check if PowerShell is available
powershell -Command "Get-Host" >nul 2>&1
if errorlevel 1 (
    echo ERROR: PowerShell is not available on this system.
    echo Please install PowerShell 5.1 or later.
    pause
    exit /b 1
)

REM Run the PowerShell script
powershell -ExecutionPolicy Bypass -File "%~dp0setup-instructor-app.ps1"

if errorlevel 1 (
    echo.
    echo Setup failed. Please check the error messages above.
    pause
    exit /b 1
)

echo.
echo ==================================================
echo Setup completed successfully!
echo ==================================================
echo.
echo Next, you need to download the gradle-wrapper.jar file.
echo.
pause

