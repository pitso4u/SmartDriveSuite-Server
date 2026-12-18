[CmdletBinding()]
param(
    [Parameter(Mandatory = $true)]
    [ValidateNotNullOrEmpty()]
    [string]$CustomerName,

    [Parameter(Mandatory = $true)]
    [ValidatePattern('^[A-Za-z0-9][A-Za-z0-9_-]*$')]
    [string]$CustomerCode,

    [string]$Version = '1.0.0',
    [string]$OutputRoot,
    [string]$DatabaseSchemaPath,
    [string]$SeedDataPath,
    [string]$ProductAssetsPath,
    [switch]$IncludePortablePostgres,
    [switch]$SkipBuild,
    [switch]$IncludeClientTestApp,
    [switch]$IncludeAuditTool,
    [switch]$AllowMissingSchema
)

$ErrorActionPreference = 'Stop'

$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
if ([string]::IsNullOrWhiteSpace($OutputRoot)) {
    $OutputRoot = Join-Path $projectRoot 'customer-releases'
}
$safeVersion = $Version -replace '[^A-Za-z0-9._-]', '-'
$releaseName = "SmartDriveSuite-$CustomerCode-v$safeVersion"
$absoluteOutputRoot = [System.IO.Path]::GetFullPath($OutputRoot)
$releaseDir = [System.IO.Path]::GetFullPath((Join-Path $absoluteOutputRoot $releaseName))
$zipPath = [System.IO.Path]::GetFullPath((Join-Path $absoluteOutputRoot "$releaseName.zip"))

$outputPrefix = $absoluteOutputRoot.TrimEnd('\') + '\'
if (-not $releaseDir.StartsWith($outputPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Release directory must stay inside the output root: $absoluteOutputRoot"
}
if (-not $zipPath.StartsWith($outputPrefix, [System.StringComparison]::OrdinalIgnoreCase)) {
    throw "Release ZIP must stay inside the output root: $absoluteOutputRoot"
}

if (-not $DatabaseSchemaPath -and -not $AllowMissingSchema) {
    throw 'DatabaseSchemaPath is required for customer releases. Use -AllowMissingSchema only for internal validation packages.'
}

function New-RandomSecret {
    param([int]$ByteCount = 32)

    $bytes = New-Object byte[] $ByteCount
    $generator = [System.Security.Cryptography.RandomNumberGenerator]::Create()
    try {
        $generator.GetBytes($bytes)
    } finally {
        $generator.Dispose()
    }

    return [Convert]::ToBase64String($bytes).TrimEnd('=').Replace('+', '-').Replace('/', '_')
}

function Copy-DirectoryContents {
    param(
        [Parameter(Mandatory = $true)][string]$Source,
        [Parameter(Mandatory = $true)][string]$Destination
    )

    New-Item -ItemType Directory -Path $Destination -Force | Out-Null
    Get-ChildItem -LiteralPath $Source -Force | Copy-Item -Destination $Destination -Recurse -Force
}

function Assert-FileExists {
    param(
        [Parameter(Mandatory = $true)][string]$Path,
        [Parameter(Mandatory = $true)][string]$Description
    )

    if (-not (Test-Path -LiteralPath $Path -PathType Leaf)) {
        throw "$Description was not found at: $Path"
    }
}

Write-Host "Building $releaseName" -ForegroundColor Cyan

if (-not $SkipBuild) {
    Write-Host 'Building admin application...' -ForegroundColor Cyan
    & npm.cmd run build-admin
    if ($LASTEXITCODE -ne 0) {
        throw 'Admin application build failed.'
    }

    if ($IncludeClientTestApp) {
        Write-Host 'Building learner client application...' -ForegroundColor Cyan
        & npm.cmd run build-client-test
        if ($LASTEXITCODE -ne 0) {
            throw 'Learner client application build failed.'
        }
    }

    Write-Host 'Building server executable...' -ForegroundColor Cyan
    & npm.cmd run build-executable
    if ($LASTEXITCODE -ne 0) {
        throw 'Server executable build failed.'
    }
}

$serverExecutable = Join-Path $projectRoot 'SmartDriveSuite-Server.exe'
$adminDist = Join-Path $projectRoot 'admin-app\dist'
$clientDist = Join-Path $projectRoot 'client-test-app\dist'
$auditToolSource = Join-Path $projectRoot 'AuditRoutes'

Assert-FileExists -Path $serverExecutable -Description 'Server executable'
Assert-FileExists -Path (Join-Path $adminDist 'index.html') -Description 'Admin production build'

if ($IncludeClientTestApp) {
    Assert-FileExists -Path (Join-Path $clientDist 'index.html') -Description 'Learner client production build'
}

if ($IncludeAuditTool) {
    Assert-FileExists -Path (Join-Path $auditToolSource 'audit-tool.html') -Description 'Question audit tool'
}

New-Item -ItemType Directory -Path $absoluteOutputRoot -Force | Out-Null

if (Test-Path -LiteralPath $releaseDir) {
    Remove-Item -LiteralPath $releaseDir -Recurse -Force
}
if (Test-Path -LiteralPath $zipPath) {
    Remove-Item -LiteralPath $zipPath -Force
}

$directories = @(
    $releaseDir,
    (Join-Path $releaseDir 'admin-app'),
    (Join-Path $releaseDir 'client-test-app'),
    (Join-Path $releaseDir 'database'),
    (Join-Path $releaseDir 'uploads'),
    (Join-Path $releaseDir 'logs'),
    (Join-Path $releaseDir 'backups'),
    (Join-Path $releaseDir 'postgres')
)

foreach ($directory in $directories) {
    New-Item -ItemType Directory -Path $directory -Force | Out-Null
}

Copy-Item -LiteralPath $serverExecutable -Destination (Join-Path $releaseDir 'SmartDriveSuite-Server.exe')
Copy-DirectoryContents -Source $adminDist -Destination (Join-Path $releaseDir 'admin-app')

if ($IncludeClientTestApp) {
    Copy-DirectoryContents -Source $clientDist -Destination (Join-Path $releaseDir 'client-test-app')
}

if ($IncludeAuditTool) {
    Copy-DirectoryContents -Source $auditToolSource -Destination (Join-Path $releaseDir 'AuditRoutes')
}

if ($ProductAssetsPath) {
    $resolvedAssets = (Resolve-Path -LiteralPath $ProductAssetsPath).Path
    if (-not (Test-Path -LiteralPath $resolvedAssets -PathType Container)) {
        throw "Product assets path must be a directory: $resolvedAssets"
    }
    Copy-DirectoryContents -Source $resolvedAssets -Destination (Join-Path $releaseDir 'uploads')
}

if ($DatabaseSchemaPath) {
    $resolvedSchema = (Resolve-Path -LiteralPath $DatabaseSchemaPath).Path
    Copy-Item -LiteralPath $resolvedSchema -Destination (Join-Path $releaseDir 'database\schema.sql')
} else {
    Set-Content -LiteralPath (Join-Path $releaseDir 'database\SCHEMA-NOT-INCLUDED.txt') -Value @'
This is an internal validation package. It does not contain a database schema
and must not be delivered to a customer.
'@ -Encoding ASCII
}

if ($SeedDataPath) {
    $resolvedSeed = (Resolve-Path -LiteralPath $SeedDataPath).Path
    Copy-Item -LiteralPath $resolvedSeed -Destination (Join-Path $releaseDir 'database\seed-data.sql')
}

if ($IncludePortablePostgres) {
    $portablePostgres = Join-Path $projectRoot 'portable-bundle\postgres'
    $portablePostgresApp = Join-Path $portablePostgres 'App'
    if (-not (Test-Path -LiteralPath $portablePostgresApp -PathType Container)) {
        throw "Portable PostgreSQL runtime was requested but was not found at: $portablePostgresApp"
    }
    Copy-DirectoryContents -Source $portablePostgresApp -Destination (Join-Path $releaseDir 'postgres\App')
}

$adminPassword = New-RandomSecret 18
$databasePassword = New-RandomSecret 24
$postgresAdminPassword = New-RandomSecret 24
$jwtSecret = New-RandomSecret 48
$jwtRefreshSecret = New-RandomSecret 48
$qrSecret = New-RandomSecret 48

$envContent = @"
NODE_ENV=production
PORT=3003
BROADCAST_PORT=45000
BROADCAST_INTERVAL=5000
MEMORY_MONITOR_INTERVAL=30000
MAX_UPLOAD_SIZE=10mb

CUSTOMER_NAME=$CustomerName
CUSTOMER_CODE=$CustomerCode
APP_VERSION=$Version

DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=smartdrive_$($CustomerCode.ToLowerInvariant())
DB_USER=smartdrive_app
DB_PASSWORD=$databasePassword
POSTGRES_ADMIN_PASSWORD=$postgresAdminPassword

ADMIN_USERNAME=admin
ADMIN_PASSWORD=$adminPassword
JWT_SECRET=$jwtSecret
JWT_REFRESH_SECRET=$jwtRefreshSecret
QR_SECRET=$qrSecret
"@

Set-Content -LiteralPath (Join-Path $releaseDir '.env') -Value $envContent -Encoding ASCII

$credentialsContent = @"
SmartDriveSuite Customer Credentials
====================================

Customer: $CustomerName
Customer code: $CustomerCode
Version: $Version

Admin URL: http://localhost:3003/admin
Admin username: admin
Admin password: $adminPassword

Database name: smartdrive_$($CustomerCode.ToLowerInvariant())
Database user: smartdrive_app
Database password: $databasePassword
PostgreSQL administrator: postgres
PostgreSQL administrator password: $postgresAdminPassword

IMPORTANT
---------
Store this file securely. Delete it from the installation folder after the
customer has recorded the credentials in a password manager.
"@

Set-Content -LiteralPath (Join-Path $releaseDir 'INITIAL-CREDENTIALS.txt') -Value $credentialsContent -Encoding UTF8

$versionContent = @"
PRODUCT=SmartDriveSuite
VERSION=$Version
CUSTOMER_NAME=$CustomerName
CUSTOMER_CODE=$CustomerCode
BUILD_DATE_UTC=$([DateTime]::UtcNow.ToString('o'))
"@

Set-Content -LiteralPath (Join-Path $releaseDir 'VERSION') -Value $versionContent -Encoding ASCII

$installScript = @'
@echo off
setlocal
cd /d "%~dp0"

echo ========================================
echo SmartDriveSuite Customer Installation
echo ========================================
echo.

if not exist ".env" (
  echo ERROR: .env is missing.
  pause
  exit /b 1
)

if not exist "SmartDriveSuite-Server.exe" (
  echo ERROR: SmartDriveSuite-Server.exe is missing.
  pause
  exit /b 1
)

if not exist "postgres\App\PgSQL\bin\psql.exe" (
  echo ERROR: Portable PostgreSQL is not included.
  echo Copy PostgreSQL Portable into the postgres folder and run Install.bat again.
  pause
  exit /b 1
)

for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="DB_DATABASE" set "DB_DATABASE=%%B"
  if "%%A"=="DB_USER" set "DB_USER=%%B"
  if "%%A"=="DB_PASSWORD" set "DB_PASSWORD=%%B"
  if "%%A"=="DB_PORT" set "DB_PORT=%%B"
  if "%%A"=="POSTGRES_ADMIN_PASSWORD" set "POSTGRES_ADMIN_PASSWORD=%%B"
)

if not defined DB_PORT set "DB_PORT=5432"
set "PG_BIN=%CD%\postgres\App\PgSQL\bin"
set "PG_DATA=%CD%\postgres\Data\data"
set "PG_LOG=%CD%\logs\postgres.log"

if not exist "%PG_DATA%\PG_VERSION" (
  echo Initializing PostgreSQL data directory...
  set "PG_PASSWORD_FILE=%TEMP%\smartdrive-pg-%RANDOM%.txt"
  >"%PG_PASSWORD_FILE%" echo %POSTGRES_ADMIN_PASSWORD%
  "%PG_BIN%\initdb.exe" -D "%PG_DATA%" -U postgres --encoding=UTF8 --auth=scram-sha-256 --pwfile="%PG_PASSWORD_FILE%"
  del /q "%PG_PASSWORD_FILE%" >nul 2>&1
  if errorlevel 1 goto :failed
)

echo Starting PostgreSQL...
"%PG_BIN%\pg_ctl.exe" -D "%PG_DATA%" -l "%PG_LOG%" -o "-p %DB_PORT%" start
if errorlevel 1 goto :failed

timeout /t 3 /nobreak >nul

echo Creating application database and user...
set "PGPASSWORD=%POSTGRES_ADMIN_PASSWORD%"
"%PG_BIN%\psql.exe" -p %DB_PORT% -U postgres -d postgres -v ON_ERROR_STOP=1 -c "DO $$ BEGIN IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = '%DB_USER%') THEN CREATE ROLE %DB_USER% LOGIN PASSWORD '%DB_PASSWORD%'; ELSE ALTER ROLE %DB_USER% WITH LOGIN PASSWORD '%DB_PASSWORD%'; END IF; END $$;"
if errorlevel 1 goto :stop_failed

"%PG_BIN%\psql.exe" -p %DB_PORT% -U postgres -d postgres -tAc "SELECT 1 FROM pg_database WHERE datname='%DB_DATABASE%'" | findstr /x "1" >nul
if errorlevel 1 (
  "%PG_BIN%\createdb.exe" -p %DB_PORT% -U postgres -O "%DB_USER%" "%DB_DATABASE%"
  if errorlevel 1 goto :stop_failed
)

if exist "database\schema.sql" (
  echo Loading database schema...
  set "PGPASSWORD=%DB_PASSWORD%"
  "%PG_BIN%\psql.exe" -p %DB_PORT% -U "%DB_USER%" -d "%DB_DATABASE%" -v ON_ERROR_STOP=1 -f "database\schema.sql"
  if errorlevel 1 goto :stop_failed
) else (
  echo WARNING: database\schema.sql is missing. The database is empty.
)

if exist "database\seed-data.sql" (
  echo Loading initial data...
  set "PGPASSWORD=%DB_PASSWORD%"
  "%PG_BIN%\psql.exe" -p %DB_PORT% -U "%DB_USER%" -d "%DB_DATABASE%" -v ON_ERROR_STOP=1 -f "database\seed-data.sql"
  if errorlevel 1 goto :stop_failed
)

set "PGPASSWORD="
"%PG_BIN%\pg_ctl.exe" -D "%PG_DATA%" stop -m fast

echo.
echo Installation completed.
echo Run Start.bat to launch SmartDriveSuite.
echo Initial credentials are in INITIAL-CREDENTIALS.txt.
pause
exit /b 0

:stop_failed
set "PGPASSWORD="
"%PG_BIN%\pg_ctl.exe" -D "%PG_DATA%" stop -m fast >nul 2>&1

:failed
echo.
echo Installation failed. Review the messages above and logs\postgres.log.
pause
exit /b 1
'@

Set-Content -LiteralPath (Join-Path $releaseDir 'Install.bat') -Value $installScript -Encoding ASCII

$startScript = @'
@echo off
setlocal
cd /d "%~dp0"

for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="PORT" set "APP_PORT=%%B"
  if "%%A"=="DB_PORT" set "DB_PORT=%%B"
)

if not defined APP_PORT set "APP_PORT=3003"
if not defined DB_PORT set "DB_PORT=5432"

if not exist "postgres\App\PgSQL\bin\pg_ctl.exe" (
  echo ERROR: Portable PostgreSQL is missing. Run Install.bat after adding it.
  pause
  exit /b 1
)

set "PG_BIN=%CD%\postgres\App\PgSQL\bin"
set "PG_DATA=%CD%\postgres\Data\data"

"%PG_BIN%\pg_ctl.exe" -D "%PG_DATA%" -l "%CD%\logs\postgres.log" -o "-p %DB_PORT%" start >nul 2>&1
timeout /t 2 /nobreak >nul

start "SmartDriveSuite Server" /min "%CD%\SmartDriveSuite-Server.exe"
timeout /t 3 /nobreak >nul

echo SmartDriveSuite is running.
echo Admin: http://localhost:%APP_PORT%/admin
echo Learner client: http://localhost:%APP_PORT%/client-test
echo.
echo Run Stop.bat to stop all services.
pause
'@

Set-Content -LiteralPath (Join-Path $releaseDir 'Start.bat') -Value $startScript -Encoding ASCII

$stopScript = @'
@echo off
setlocal
cd /d "%~dp0"

taskkill /F /IM SmartDriveSuite-Server.exe /T >nul 2>&1

if exist "postgres\App\PgSQL\bin\pg_ctl.exe" (
  "postgres\App\PgSQL\bin\pg_ctl.exe" -D "postgres\Data\data" stop -m fast >nul 2>&1
)

echo SmartDriveSuite services stopped.
timeout /t 2 /nobreak >nul
'@

Set-Content -LiteralPath (Join-Path $releaseDir 'Stop.bat') -Value $stopScript -Encoding ASCII

$backupScript = @'
@echo off
setlocal
cd /d "%~dp0"

for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="DB_DATABASE" set "DB_DATABASE=%%B"
  if "%%A"=="DB_USER" set "DB_USER=%%B"
  if "%%A"=="DB_PASSWORD" set "DB_PASSWORD=%%B"
  if "%%A"=="DB_PORT" set "DB_PORT=%%B"
)

if not defined DB_PORT set "DB_PORT=5432"

for /f %%I in ('powershell -NoProfile -Command "Get-Date -Format yyyyMMdd-HHmmss"') do set "STAMP=%%I"
set "BACKUP_FILE=%CD%\backups\%DB_DATABASE%-%STAMP%.backup"
set "PGPASSWORD=%DB_PASSWORD%"

"postgres\App\PgSQL\bin\pg_dump.exe" -p %DB_PORT% -U "%DB_USER%" -d "%DB_DATABASE%" -F c -f "%BACKUP_FILE%"
if errorlevel 1 (
  echo Backup failed.
  set "PGPASSWORD="
  pause
  exit /b 1
)

set "PGPASSWORD="
echo Backup created: %BACKUP_FILE%
pause
'@

Set-Content -LiteralPath (Join-Path $releaseDir 'Backup.bat') -Value $backupScript -Encoding ASCII

$restoreScript = @'
@echo off
setlocal
cd /d "%~dp0"

if "%~1"=="" (
  echo Drag a .backup file onto Restore.bat, or run:
  echo Restore.bat "C:\path\to\backup.backup"
  pause
  exit /b 1
)

for /f "usebackq tokens=1,* delims==" %%A in (".env") do (
  if "%%A"=="DB_DATABASE" set "DB_DATABASE=%%B"
  if "%%A"=="DB_USER" set "DB_USER=%%B"
  if "%%A"=="DB_PASSWORD" set "DB_PASSWORD=%%B"
  if "%%A"=="DB_PORT" set "DB_PORT=%%B"
)

if not defined DB_PORT set "DB_PORT=5432"
set "PGPASSWORD=%DB_PASSWORD%"

"postgres\App\PgSQL\bin\pg_restore.exe" -p %DB_PORT% -U "%DB_USER%" -d "%DB_DATABASE%" --clean --if-exists "%~1"
if errorlevel 1 (
  echo Restore failed.
  set "PGPASSWORD="
  pause
  exit /b 1
)

set "PGPASSWORD="
echo Restore completed.
pause
'@

Set-Content -LiteralPath (Join-Path $releaseDir 'Restore.bat') -Value $restoreScript -Encoding ASCII

$readmeContent = @"
SmartDriveSuite Customer Release
================================

Customer: $CustomerName
Customer code: $CustomerCode
Version: $Version

FIRST INSTALLATION
------------------
1. Ensure Portable PostgreSQL exists under postgres\App\PgSQL.
2. Run Install.bat.
3. Run Start.bat.
4. Open http://localhost:3003/admin.
5. Record INITIAL-CREDENTIALS.txt securely, then remove that file.

DAILY USE
---------
- Start.bat starts PostgreSQL and SmartDriveSuite.
- Stop.bat stops both services.
- Backup.bat creates a timestamped database backup.
- Restore.bat restores a selected custom-format PostgreSQL backup.

FOLDERS
-------
- admin-app: production admin interface
- client-test-app: optional learner testing interface
- database: clean schema and optional seed data
- uploads: product question images and customer uploads
- backups: database backups
- logs: application and PostgreSQL logs
- postgres: portable PostgreSQL runtime and data

IMPORTANT
---------
- Keep the entire installation folder together.
- Back up the backups and uploads folders to another device.
- Do not share .env or INITIAL-CREDENTIALS.txt.
- This release is assigned to $CustomerName.
"@

Set-Content -LiteralPath (Join-Path $releaseDir 'README.txt') -Value $readmeContent -Encoding UTF8

$manifestFiles = Get-ChildItem -LiteralPath $releaseDir -Recurse -File |
    Where-Object { $_.Name -ne 'MANIFEST.sha256' } |
    Sort-Object FullName

$manifestLines = foreach ($file in $manifestFiles) {
    $hash = (Get-FileHash -LiteralPath $file.FullName -Algorithm SHA256).Hash.ToLowerInvariant()
    $relativePath = $file.FullName.Substring($releaseDir.Length + 1)
    "$hash  $relativePath"
}

Set-Content -LiteralPath (Join-Path $releaseDir 'MANIFEST.sha256') -Value $manifestLines -Encoding ASCII

$tarCommand = Get-Command tar.exe -ErrorAction SilentlyContinue
if ($tarCommand) {
    Push-Location $absoluteOutputRoot
    try {
        & $tarCommand.Source -a -c -f $zipPath $releaseName
        if ($LASTEXITCODE -ne 0) {
            throw 'tar.exe failed to create the release ZIP.'
        }
    } finally {
        Pop-Location
    }
} else {
    Compress-Archive -LiteralPath $releaseDir -DestinationPath $zipPath -CompressionLevel Optimal
}

Write-Host ''
Write-Host 'Customer release created successfully.' -ForegroundColor Green
Write-Host "Folder: $releaseDir" -ForegroundColor Green
Write-Host "ZIP:    $zipPath" -ForegroundColor Green
Write-Host ''
Write-Host 'Security note: INITIAL-CREDENTIALS.txt contains customer secrets.' -ForegroundColor Yellow
