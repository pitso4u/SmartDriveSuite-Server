# SmartDriveSuite Portable Bundle Creator
# This script creates a portable package with all necessary components

param(
    [string]$OutputDir = ".\portable-bundle",
    [switch]$IncludePostgres
)

Write-Host "Creating SmartDriveSuite Portable Bundle..." -ForegroundColor Green
Write-Host "Output directory: $OutputDir" -ForegroundColor Yellow

# Create output directory
if (Test-Path $OutputDir) {
    Write-Host "Removing existing output directory..." -ForegroundColor Yellow
    Remove-Item -Recurse -Force $OutputDir
}

New-Item -ItemType Directory -Path $OutputDir | Out-Null
New-Item -ItemType Directory -Path "$OutputDir\postgres" | Out-Null
New-Item -ItemType Directory -Path "$OutputDir\server" | Out-Null
New-Item -ItemType Directory -Path "$OutputDir\admin-app" | Out-Null
New-Item -ItemType Directory -Path "$OutputDir\data" | Out-Null

Write-Host "`nBuilding server executable..." -ForegroundColor Cyan
# Build the server executable
npm run build-executable

if (Test-Path "SmartDriveSuite-Server.exe") {
    Write-Host "[OK] Server executable built successfully" -ForegroundColor Green
    Copy-Item "SmartDriveSuite-Server.exe" "$OutputDir\"
} else {
    Write-Host "[ERROR] Failed to build server executable" -ForegroundColor Red
    exit 1
}

Write-Host "`nCopying admin app..." -ForegroundColor Cyan
if (Test-Path "admin-app\dist") {
    Copy-Item -Recurse "admin-app\dist\*" "$OutputDir\admin-app\"
    Write-Host "[OK] Admin app copied" -ForegroundColor Green
} else {
    Write-Host "[ERROR] Admin app not built. Run 'npm run build-admin' first" -ForegroundColor Red
    exit 1
}

Write-Host "`nCopying necessary files and directories..." -ForegroundColor Cyan
Copy-Item "uploads" -Recurse "$OutputDir\server\"
Copy-Item "models" -Recurse "$OutputDir\server\"
Copy-Item "routes" -Recurse "$OutputDir\server\"
Copy-Item "utils" -Recurse "$OutputDir\server\"
Copy-Item "migrations" -Recurse "$OutputDir\server\"
Copy-Item "db.js" "$OutputDir\server\"
Copy-Item "logger.js" "$OutputDir\server\"

Write-Host "[OK] Files copied" -ForegroundColor Green

# Create a .env file for the portable bundle
Write-Host "`nCreating portable .env file..." -ForegroundColor Cyan
$envContent = @"
# Portable Bundle Configuration
NODE_ENV=production
PORT=3003

# Database Configuration (PostgreSQL Portable)
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=smartdrive_db
DB_USER=postgres
DB_PASSWORD=postgres

# JWT Configuration
JWT_SECRET=portable-secret-change-in-production

# Broadcast Configuration
BROADCAST_PORT=45000
BROADCAST_INTERVAL=5000

# Memory Configuration
MEMORY_MONITOR_INTERVAL=30000
MAX_UPLOAD_SIZE=10mb

# Server Identifier
SERVER_NUMBER=1
"@
Set-Content -Path (Join-Path $OutputDir ".env") -Value $envContent -Encoding UTF8

Write-Host "[OK] Environment file created" -ForegroundColor Green

# Create startup script
Write-Host "`nCreating startup script..." -ForegroundColor Cyan
$startupScript = @'
@echo off
echo ========================================
echo SmartDriveSuite Portable Server
echo ========================================
echo.

cd /d "%~dp0"

echo Starting PostgreSQL Portable...
start /B .\postgres\pgsql\bin\pg_ctl.exe -D .\data\postgres -l .\data\postgres\log\server.log start

echo Waiting for PostgreSQL to start...
timeout /t 5 /nobreak > nul

echo Starting SmartDriveSuite Server...
start /B SmartDriveSuite-Server.exe

echo Waiting for server to start...
timeout /t 3 /nobreak > nul

echo.
echo ========================================
echo Server Started!
echo ========================================
echo.
echo PostgreSQL: http://localhost:5432
echo API Server: http://localhost:3003
echo Admin App:  http://localhost:3003/admin
echo.
echo Server is running in the background.
echo Close this window to stop the server.
echo.
echo Press any key to stop the server...
pause > nul

echo Stopping server...
taskkill /F /IM SmartDriveSuite-Server.exe /T > nul 2>&1

echo Stopping PostgreSQL...
.\postgres\pgsql\bin\pg_ctl.exe -D .\data\postgres stop -m fast

echo.
echo Server stopped. Goodbye!
pause
'@

Set-Content -Path (Join-Path $OutputDir "Start-Server.bat") -Value $startupScript -Encoding ASCII

Write-Host "[OK] Startup script created" -ForegroundColor Green

# Create README
Write-Host "`nCreating README..." -ForegroundColor Cyan
$readme = @'
# SmartDriveSuite Portable Bundle

This is a portable version of SmartDriveSuite that can run on any Windows machine without installation.

## Quick Start

1. Copy the entire portable-bundle folder to your target computer
2. Download PostgreSQL Portable from: https://github.com/garethflowers/postgresql-portable/releases
3. Extract PostgreSQL Portable to the `postgres` folder
4. Initialize the database (first time only):
   - Run `Initialize-Database.bat`
   - This will set up the database with your existing data
5. Run `Start-Server.bat` to start the server

## Contents

- `SmartDriveSuite-Server.exe` - The main server executable
- `admin-app/` - The React admin interface
- `server/` - Server files and data
- `postgres/` - PostgreSQL Portable installation
- `data/` - Database files
- `.env` - Configuration file

## Access Points

- Admin Interface: http://localhost:3003/admin
- API Server: http://localhost:3003

## Database Setup

### First Time Setup

1. Download PostgreSQL Portable from GitHub
2. Extract to the `postgres` folder
3. Run `Initialize-Database.bat` to import your database

### Import Existing Database

If you have a database backup:

```bash
# In the portable-bundle directory
.\postgres\pgsql\bin\pg_restore.exe -U postgres -d smartdrive_db -c -v "path\to\your\backup.sql"
```

### Update Database

To sync data from the original server:

1. Export from source server:
   ```bash
   pg_dump -U postgres -h source_ip -p 5432 -F c -b -v -f backup.backup smartdrive_db
   ```

2. Import to portable bundle:
   ```bash
   .\postgres\pgsql\bin\pg_restore.exe -U postgres -d smartdrivesuite -c -v backup.backup
   ```

## Stopping the Server

- Press any key in the console window to stop both the server and PostgreSQL
- Or close the console window

## Configuration

Edit `.env` to modify:
- Database settings
- Port numbers
- JWT secret
- Other server settings

## Troubleshooting

### PostgreSQL not starting
- Check the `data\postgres\log\server.log` file
- Ensure no other PostgreSQL instance is running
- Try deleting `data\postgres` and reinitializing

### Port already in use
- Change `PORT` in `.env` to a different port (e.g., 3004)
- Update admin app configuration

### Database connection errors
- Ensure PostgreSQL started successfully
- Check PostgreSQL logs
- Verify `.env` configuration

## Support

For issues or questions:
1. Check the logs in the `data\postgres\log\` directory
2. Review server logs
3. Contact the development team
'@

Set-Content -Path (Join-Path $OutputDir "README.md") -Value $readme -Encoding UTF8

Write-Host "[OK] README created" -ForegroundColor Green

# Create database initialization script
$initScript = @'
@echo off
echo ========================================
echo SmartDriveSuite Database Initialization
echo ========================================
echo.

cd /d "%~dp0"

echo This script will initialize the PostgreSQL database.
echo.
echo IMPORTANT: PostgreSQL Portable must be installed in the 'postgres' folder first!
echo.
echo Download from: https://github.com/garethflowers/postgresql-portable/releases
echo.

if not exist ".\postgres\pgsql\bin\pg_ctl.exe" (
    echo ERROR: PostgreSQL Portable not found in .\postgres\pgsql\
    echo.
    echo Please download and extract PostgreSQL Portable to the 'postgres' folder
    pause
    exit /b 1
)

echo Starting PostgreSQL Portable...
start /B .\postgres\pgsql\bin\pg_ctl.exe -D .\data\postgres -l .\data\postgres\log\server.log start

echo Waiting for PostgreSQL to start...
timeout /t 5 /nobreak > nul

echo.
echo Creating database...
.\postgres\pgsql\bin\psql.exe -U postgres -c "CREATE DATABASE smartdrive_db;" 2>nul

echo.
echo Database initialized. You can now:
echo 1. Run database migrations from the migrations folder
echo 2. Import a database backup using pg_restore
echo 3. Start the server with Start-Server.bat
echo.

pause

echo Stopping PostgreSQL...
.\postgres\pgsql\bin\pg_ctl.exe -D .\data\postgres stop -m fast

echo Done!
'@

Set-Content -Path (Join-Path $OutputDir "Initialize-Database.bat") -Value $initScript -Encoding ASCII

Write-Host "[OK] Database initialization script created" -ForegroundColor Green

Write-Host "`n========================================" -ForegroundColor Green
Write-Host "Portable bundle created successfully!" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host "`nNext steps:" -ForegroundColor Yellow
Write-Host "1. Download PostgreSQL Portable from: https://github.com/garethflowers/postgresql-portable/releases"
Write-Host "2. Extract PostgreSQL Portable to: $OutputDir\postgres"
Write-Host "3. Copy your database backup to the bundle"
Write-Host "4. Run Initialize-Database.bat (first time only)"
Write-Host "5. Run Start-Server.bat to start the server"
Write-Host "`nBundle location: $OutputDir" -ForegroundColor Cyan
