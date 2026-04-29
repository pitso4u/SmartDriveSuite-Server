@echo off
echo ========================================
echo   LAUNCH-ADMIN.BAT STARTED
echo ========================================
echo.
cd /d "%~dp0"
title SmartDriveSuite Admin App
echo Current directory: %CD%
echo.
echo ========================================
echo   SmartDriveSuite Admin App
echo ========================================
echo.
if not exist "package.json" (
    echo ERROR: package.json not found!
    echo Current directory: %CD%
    echo.
    echo This window will stay open for 30 seconds so you can see the error.
    timeout /t 30
    pause
    exit /b 1
)
echo Starting admin app with: npm run dev
echo.
npm run dev
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ========================================
    echo ERROR: npm run dev failed with error code %ERRORLEVEL%
    echo ========================================
    echo.
)
echo.
echo ========================================
echo Admin app stopped.
echo ========================================
echo.
echo This window will stay open. Press any key to close.
pause

