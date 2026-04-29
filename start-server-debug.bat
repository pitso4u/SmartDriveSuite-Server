@echo off
title SmartDriveSuite Server - Debug
cd /d "%~dp0"
echo ========================================
echo   SmartDriveSuite Server - Debug Mode
echo ========================================
echo.
echo Current directory: %CD%
echo.
echo Checking Node.js...
where node
echo.
echo Checking npm...
where npm
echo.
echo Checking package.json...
if exist "package.json" (
    echo package.json exists
) else (
    echo ERROR: package.json NOT found!
)
echo.
echo Checking node_modules...
if exist "node_modules" (
    echo node_modules exists
) else (
    echo WARNING: node_modules NOT found!
)
echo.
echo Checking for nodemon...
if exist "node_modules\.bin\nodemon.cmd" (
    echo nodemon found in node_modules
) else (
    echo WARNING: nodemon NOT found in node_modules
)
echo.
echo Attempting to start server...
echo.
npm start
echo.
echo ========================================
echo Server process ended.
echo Press any key to close this window...
pause >nul

