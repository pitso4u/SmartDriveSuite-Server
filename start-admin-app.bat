@echo off
title SmartDriveSuite Admin App
cd /d "%~dp0\admin-app"
echo ========================================
echo   SmartDriveSuite Admin App Launcher
echo ========================================
echo.
if not exist "package.json" (
    echo ERROR: package.json not found!
    echo Please make sure the admin-app directory exists.
    pause
    exit /b 1
)
if not exist "node_modules" (
    echo WARNING: node_modules not found!
    echo Please run 'npm install' first in the admin-app directory.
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

