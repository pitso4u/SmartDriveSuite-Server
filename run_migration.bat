@echo off
echo Running database migration to remove unused fields...
echo.

REM Set database connection parameters (adjust as needed)
set DB_HOST=localhost
set DB_PORT=5432
set DB_NAME=bakubung_learners
set DB_USER=postgres

echo Connecting to database: %DB_NAME% on %DB_HOST%:%DB_PORT%
echo.

REM Run the migration
psql -h %DB_HOST% -p %DB_PORT% -U %DB_USER% -d %DB_NAME% -f migrations\remove_unused_fields.sql

if %ERRORLEVEL% equ 0 (
    echo.
    echo Migration completed successfully!
) else (
    echo.
    echo Migration failed with error code %ERRORLEVEL%
)

echo.
pause
