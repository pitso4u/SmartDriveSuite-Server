@echo off
title TEST - This window should stay open
echo ========================================
echo   TEST WINDOW
echo ========================================
echo.
echo If you can see this message, the batch file is working.
echo.
echo Current directory: %CD%
echo.
echo This window will stay open for 10 seconds...
timeout /t 10
echo.
echo Test complete. Window should stay open.
pause

