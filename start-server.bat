@echo off
title SmartDriveSuite Server
cd /d "%~dp0"
echo ========================================
echo   SmartDriveSuite Server Launcher
echo ========================================
echo.
if not exist "package.json" (
    echo ERROR: package.json not found!
    echo Please make sure you're running this from the Server directory.
    pause
    exit /b 1
)
if not exist "node_modules" (
    echo WARNING: node_modules not found!
    echo Please run 'npm install' first.
    echo.
    pause
)
echo Starting SmartDriveSuite Server...
echo.
echo The server will start in a moment...
echo Press Ctrl+C to stop the server when done.
echo.
echo ========================================
echo.
npm start
pause

