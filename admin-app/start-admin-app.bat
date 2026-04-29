@echo off
title SmartDriveSuite Admin App
cd /d "%~dp0"
echo ========================================
echo   SmartDriveSuite Admin App Launcher
echo ========================================
echo.
if not exist "package.json" (
    echo ERROR: package.json not found!
    echo Please make sure you're running this from the admin-app directory.
    pause
    exit /b 1
)
if not exist "node_modules" (
    echo WARNING: node_modules not found!
    echo Please run 'npm install' first.
    echo.
    pause
)
echo Starting SmartDriveSuite Admin App...
echo.
echo The admin app will start in a moment...
echo Press Ctrl+C to stop the admin app when done.
echo.
echo ========================================
echo.
npm run dev
pause

