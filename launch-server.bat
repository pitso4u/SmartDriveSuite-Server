@echo off
echo ========================================
echo   LAUNCH-SERVER.BAT STARTED
echo ========================================
echo.
cd /d "%~dp0"
title SmartDriveSuite Server
echo Current directory: %CD%
echo.
echo ========================================
echo   SmartDriveSuite Server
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
echo Starting server with: npm start
echo.
npm start
if %ERRORLEVEL% NEQ 0 (
    echo.
    echo ========================================
    echo ERROR: npm start failed with error code %ERRORLEVEL%
    echo ========================================
    echo.
)
echo.
echo ========================================
echo Server stopped.
echo ========================================
echo.
echo This window will stay open. Press any key to close.
pause

