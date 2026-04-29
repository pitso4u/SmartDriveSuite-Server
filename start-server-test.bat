@echo off
title SmartDriveSuite Server - TEST
cd /d "%~dp0"
echo ========================================
echo   SmartDriveSuite Server - TEST MODE
echo ========================================
echo.
echo Current directory: %CD%
echo.
echo Testing npm start command...
echo.
npm start
echo.
echo ========================================
echo npm start command completed.
echo This window should stay open.
echo ========================================
echo.
pause

