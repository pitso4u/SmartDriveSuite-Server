@echo off
title SmartDriveSuite - Starting All Services
cd /d "%~dp0"

echo ========================================
echo   Starting SmartDriveSuite Services
echo ========================================
echo.

REM Skip detailed checks - proceed directly to launching services
echo Preparing to launch services...
echo.

REM Check if server node_modules exists
if not exist "node_modules" (
    echo WARNING: Server node_modules not found!
    echo Installing server dependencies...
    call npm install
)

REM Check if admin-app node_modules exists
if not exist "admin-app\node_modules" (
    echo WARNING: Admin app node_modules not found!
    echo Installing admin app dependencies...
    cd admin-app
    call npm install
    cd ..
)

echo.
echo Checking if services are already running...
echo.

REM Check if server is already running (port 3003)
netstat -ano | findstr ":3003" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [OK] Server is not running, will start it
    set START_SERVER=1
) else (
    echo [INFO] Server is already running on port 3003
    set START_SERVER=0
)

REM Check if admin app is already running (port 3001)
netstat -ano | findstr ":3001" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [OK] Admin app is not running, will start it
    set START_ADMIN=1
) else (
    echo [INFO] Admin app is already running on port 3001
    set START_ADMIN=0
)

echo.

REM Check if both are already running
if %START_SERVER% EQU 0 (
    if %START_ADMIN% EQU 0 (
        echo ========================================
        echo Both services are already running!
        echo ========================================
        echo.
        echo The server and admin app are already active.
        echo Check your taskbar for the minimized windows.
        echo.
        echo Press any key to close this window...
        echo ========================================
        pause >nul
        exit /b 0
    )
)

echo Opening windows for services that need to be started...
echo.

REM Start server if not running
if %START_SERVER% EQU 1 (
    echo Starting server window...
    if exist "launch-server.bat" (
        echo Launching server...
        start "SmartDriveSuite Server" cmd /k "%~dp0launch-server.bat"
        timeout /t 2 /nobreak >nul
    ) else (
        echo ERROR: launch-server.bat not found!
        pause
        exit /b 1
    )
)

REM Start admin app if not running
if %START_ADMIN% EQU 1 (
    echo Starting admin app window...
    if exist "admin-app\launch-admin.bat" (
        echo Launching admin app...
        start "SmartDriveSuite Admin App" cmd /k "%~dp0admin-app\launch-admin.bat"
    ) else (
        echo ERROR: launch-admin.bat not found!
        pause
        exit /b 1
    )
)

echo.
echo ========================================
echo Services launched successfully!
echo Check the windows that opened.
echo.
echo Press any key to close this window...
echo ========================================
pause >nul
