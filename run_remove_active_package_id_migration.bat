@echo off
echo Running database migration to remove active_package_id column...
echo.

REM Set database connection parameters (adjust as needed)
set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=bakubung_learners
set DB_USER=postgres

echo Connecting to database: %DB_NAME% on %DB_HOST%:%DB_PORT%
echo.

REM Run the migration
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f migrations\remove_active_package_id.sql

if %ERRORLEVEL% equ 0 (
    echo.
    echo Migration completed successfully!
) else (
    echo.
    echo Migration failed with error code %ERRORLEVEL%
)

echo.
pause
