@echo off
echo ============================================
echo Fixing image_url values in smartdrive_db
echo Converting full http URLs to relative paths
echo ============================================

REM ---- CONFIG (edit if needed) ----
set DB_NAME=smartdrive_db
set DB_USER=postgres
set DB_HOST=localhost
set DB_PORT=5432

REM ---- RUN SAFE UPDATE ----
psql ^
  -h %DB_HOST% ^
  -p %DB_PORT% ^
  -U %DB_USER% ^
  -d %DB_NAME% ^
  -v ON_ERROR_STOP=1 ^
  -c "BEGIN; UPDATE signs SET image_url = regexp_replace(image_url, '^.*[\\\\/]', '') WHERE image_url IS NOT NULL AND (image_url LIKE 'http%' OR image_url LIKE '%%/uploads/%%' OR image_url LIKE '%%api/uploads/%%' OR image_url LIKE '/uploads/%%' OR image_url LIKE 'uploads/%%'); COMMIT;"

IF %ERRORLEVEL% NEQ 0 (
  echo.
  echo ❌ ERROR: Update failed. No changes were committed.
  pause
  exit /b 1
)

echo.
echo ✅ DONE! image_url values fixed successfully.
echo.
echo Verifying remaining bad image_url values...
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% ^
  -c "SELECT COUNT(*) AS remaining_bad_image_urls FROM signs WHERE image_url LIKE 'http%%' OR image_url LIKE '%%/%%' OR image_url LIKE '%%\\%%';"

echo.
pause


