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

REM Check that Node.js and npm are available at all
where node >nul 2>&1
if errorlevel 1 (
    echo ========================================
    echo ERROR: Node.js is not installed or not on PATH!
    echo ========================================
    echo.
    echo SmartDriveSuite needs Node.js 18 or newer to run.
    echo Install it from https://nodejs.org/ and run this script again.
    echo.
    echo Press any key to close this window...
    pause >nul
    exit /b 1
)

where npm >nul 2>&1
if errorlevel 1 (
    echo ========================================
    echo ERROR: npm is not installed or not on PATH!
    echo ========================================
    echo.
    echo npm normally ships with Node.js. Reinstall Node.js and try again.
    echo.
    echo Press any key to close this window...
    pause >nul
    exit /b 1
)

REM The server reads its database configuration from a .env file. A clean
REM clone has only .env.example, so warn clearly instead of letting the
REM server fail with a confusing connection error later.
if not exist ".env" (
    echo ========================================
    echo WARNING: .env file not found!
    echo ========================================
    echo.
    echo The server needs a .env file with the database settings.
    echo Copy .env.example to .env and fill in your values:
    echo.
    echo     copy .env.example .env
    echo.
    echo The server will not be able to reach the database until you do.
    echo.
)

REM Check if server node_modules exists
if not exist "node_modules" (
    echo WARNING: Server node_modules not found!
    echo Installing server dependencies...
    call npm install
    if errorlevel 1 (
        echo.
        echo ERROR: Failed to install server dependencies.
        echo Check your internet connection and try again.
        echo.
        pause >nul
        exit /b 1
    )
)

REM Check if admin-app node_modules exists
if not exist "admin-app\node_modules" (
    echo WARNING: Admin app node_modules not found!
    echo Installing admin app dependencies...
    cd admin-app
    call npm install
    if errorlevel 1 (
        cd ..
        echo.
        echo ERROR: Failed to install admin app dependencies.
        echo.
        pause >nul
        exit /b 1
    )
    cd ..
)

REM Check if client test app node_modules exists
if not exist "client-test-app\node_modules" (
    echo WARNING: Client test app node_modules not found!
    echo Installing client test app dependencies...
    cd client-test-app
    call npm install
    if errorlevel 1 (
        cd ..
        echo.
        echo ERROR: Failed to install client test app dependencies.
        echo.
        pause >nul
        exit /b 1
    )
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

REM Check if client test app is already running (port 3002)
netstat -ano | findstr ":3002" | findstr "LISTENING" >nul 2>&1
if errorlevel 1 (
    echo [OK] Client test app is not running, will start it
    set START_CLIENT=1
) else (
    echo [INFO] Client test app is already running on port 3002
    set START_CLIENT=0
)

echo.

REM Check if all are already running
if %START_SERVER% EQU 0 (
    if %START_ADMIN% EQU 0 (
        if %START_CLIENT% EQU 0 (
            echo ========================================
            echo All services are already running!
            echo ========================================
            echo.
            echo The server, admin app, and client app are already active.
            echo Check your taskbar for the minimized windows.
            echo.
            echo Press any key to close this window...
            echo ========================================
            pause >nul
            exit /b 0
        )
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

REM Start client test app if not running
if %START_CLIENT% EQU 1 (
    echo Starting client test app window...
    if exist "client-test-app\launch-client.bat" (
        echo Launching client test app...
        start "SmartDriveSuite Client Test App" cmd /k "%~dp0client-test-app\launch-client.bat"
    ) else (
        echo ERROR: launch-client.bat not found!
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
