@echo off
echo Running registration date migration...

REM Set PostgreSQL connection details
set PGHOST=localhost
set PGPORT=5432
set PGDATABASE=bakubung_learners
set PGUSER=postgres
set PGPASSWORD=your_password_here

REM Run the migration
psql -h %PGHOST% -p %PGPORT% -d %PGDATABASE% -U %PGUSER% -f migrations\add_registration_date.sql

if %ERRORLEVEL% EQU 0 (
    echo Migration completed successfully!
) else (
    echo Migration failed. Please check the error messages above.
    pause
)

pause
