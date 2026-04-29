# SmartDriveSuite Server Setup Script for Windows
# This script sets up the complete server environment on a new Windows machine

param(
    [string]$ServerNumber = "1",
    [switch]$SkipAndroidSDK = $false
)

Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "SmartDriveSuite Server Setup" -ForegroundColor Cyan
Write-Host "Server Number: $ServerNumber" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""

# Check if running as Administrator
$isAdmin = ([Security.Principal.WindowsPrincipal] [Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)
if (-not $isAdmin) {
    Write-Host "Warning: Not running as Administrator. Some steps may fail." -ForegroundColor Yellow
    Write-Host ""
}

# Step 1: Check and install Node.js
Write-Host "[1/10] Checking Node.js installation..." -ForegroundColor Green
$nodeVersion = node --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Node.js not found. Please install Node.js from https://nodejs.org/" -ForegroundColor Red
    Write-Host "After installation, run this script again." -ForegroundColor Yellow
    exit 1
}
Write-Host "Node.js version: $nodeVersion" -ForegroundColor Green
Write-Host ""

# Step 2: Check and install PostgreSQL
Write-Host "[2/10] Checking PostgreSQL installation..." -ForegroundColor Green
$pgVersion = psql --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "PostgreSQL not found. Installing via chocolatey..." -ForegroundColor Yellow
    if (Get-Command choco -ErrorAction SilentlyContinue) {
        choco install postgresql -y
    } else {
        Write-Host "Chocolatey not found. Please install PostgreSQL manually from https://www.postgresql.org/download/windows/" -ForegroundColor Red
        Write-Host "After installation, run this script again." -ForegroundColor Yellow
        exit 1
    }
} else {
    Write-Host "PostgreSQL version: $pgVersion" -ForegroundColor Green
}
Write-Host ""

# Step 3: Install Python (if not already installed)
Write-Host "[3/10] Checking Python installation..." -ForegroundColor Green
$pythonVersion = python --version 2>$null
if ($LASTEXITCODE -ne 0) {
    Write-Host "Python not found. Installing Python 3.11+ required for PDF conversion..." -ForegroundColor Yellow
    if (Get-Command choco -ErrorAction SilentlyContinue) {
        choco install python -y
    } else {
        Write-Host "Chocolatey not found. Please install Python manually from https://www.python.org/downloads/" -ForegroundColor Red
    }
} else {
    Write-Host "Python version: $pythonVersion" -ForegroundColor Green
}
Write-Host ""

# Step 4: Install npm dependencies
Write-Host "[4/10] Installing Node.js dependencies..." -ForegroundColor Green
npm install
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install dependencies. Check the error above." -ForegroundColor Red
    exit 1
}
Write-Host "Dependencies installed successfully." -ForegroundColor Green
Write-Host ""

# Step 5: Setup Python virtual environment for PDF converter
Write-Host "[5/10] Setting up Python virtual environment..." -ForegroundColor Green
if (Test-Path "pdf_converter_env") {
    Write-Host "Python virtual environment already exists." -ForegroundColor Yellow
} else {
    python -m venv pdf_converter_env
    Write-Host "Virtual environment created." -ForegroundColor Green
}

# Activate and install Python dependencies
& ".\pdf_converter_env\Scripts\Activate.ps1"
pip install --upgrade pip
pip install pdf2image pillow
if ($LASTEXITCODE -ne 0) {
    Write-Host "Failed to install Python dependencies." -ForegroundColor Red
} else {
    Write-Host "Python dependencies installed successfully." -ForegroundColor Green
}
Write-Host ""

# Step 6: Setup Android build environment (if not skipped)
if (-not $SkipAndroidSDK) {
    Write-Host "[6/10] Checking Android build environment..." -ForegroundColor Green
    $javaVersion = java -version 2>&1 | Select-String "version"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "Java JDK not found. Installing OpenJDK 11..." -ForegroundColor Yellow
        if (Get-Command choco -ErrorAction SilentlyContinue) {
            choco install openjdk11 -y
        } else {
            Write-Host "Chocolatey not found. Please install JDK 11 manually from https://adoptium.net/" -ForegroundColor Yellow
        }
    } else {
        Write-Host "Java installed: $javaVersion" -ForegroundColor Green
    }

    # Check for Android SDK
    if (-not $env:ANDROID_HOME) {
        Write-Host "ANDROID_HOME not set. Please set up Android SDK:" -ForegroundColor Yellow
        Write-Host "1. Install Android Studio from https://developer.android.com/studio" -ForegroundColor Yellow
        Write-Host "2. Open Android Studio and install SDK Platform 34" -ForegroundColor Yellow
        Write-Host "3. Set ANDROID_HOME environment variable to SDK location" -ForegroundColor Yellow
    } else {
        Write-Host "Android SDK found at: $env:ANDROID_HOME" -ForegroundColor Green
    }
    Write-Host ""
}

# Step 7: Create .env file from template
Write-Host "[7/10] Setting up environment configuration..." -ForegroundColor Green
if (-not (Test-Path ".env")) {
    Write-Host "Creating .env file from template..." -ForegroundColor Yellow
    
    $envContent = @"
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smartdrivesuite
DB_USER=postgres
DB_PASSWORD=your_password_here

# Server Configuration
PORT=3003
NODE_ENV=production

# JWT Secret (CHANGE THIS TO A SECURE RANDOM STRING)
JWT_SECRET=$(New-Guid)

# Broadcast Configuration
BROADCAST_PORT=45000

# Server Identifier
SERVER_NUMBER=$ServerNumber

# API Configuration
API_VERSION=v1

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_PATH=./uploads

# Logging
LOG_LEVEL=info
LOG_PATH=./logs

# Security
BCRYPT_ROUNDS=10
"@
    
    $envContent | Out-File -FilePath ".env" -Encoding utf8
    Write-Host ".env file created. IMPORTANT: Edit .env and set your database password!" -ForegroundColor Yellow
} else {
    Write-Host ".env file already exists." -ForegroundColor Green
}
Write-Host ""

# Step 8: Create necessary directories
Write-Host "[8/10] Creating necessary directories..." -ForegroundColor Green
$directories = @("uploads", "logs", "instructorMobiApp\app\build", "instructorMobiApp\build")
foreach ($dir in $directories) {
    if (-not (Test-Path $dir)) {
        New-Item -ItemType Directory -Path $dir -Force | Out-Null
        Write-Host "Created: $dir" -ForegroundColor Gray
    }
}
Write-Host "Directories created." -ForegroundColor Green
Write-Host ""

# Step 9: Setup database
Write-Host "[9/10] Setting up database..." -ForegroundColor Green
Write-Host "Please ensure PostgreSQL is running and create the database manually:" -ForegroundColor Yellow
Write-Host "  1. Open pgAdmin or psql command line" -ForegroundColor Yellow
Write-Host "  2. Create database: CREATE DATABASE smartdrivesuite;" -ForegroundColor Yellow
Write-Host "  3. Run migrations from ./migrations/ directory" -ForegroundColor Yellow
Write-Host ""

# Step 10: Final verification
Write-Host "[10/10] Running final verification..." -ForegroundColor Green
$issues = @()

if (-not (Test-Path "node_modules")) {
    $issues += "Node modules not found"
}

if (-not (Test-Path ".env")) {
    $issues += ".env file not found"
}

if ($issues.Count -gt 0) {
    Write-Host "Issues found:" -ForegroundColor Red
    foreach ($issue in $issues) {
        Write-Host "  - $issue" -ForegroundColor Red
    }
} else {
    Write-Host "All checks passed!" -ForegroundColor Green
}
Write-Host ""

# Summary
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host "Setup Complete!" -ForegroundColor Cyan
Write-Host "=============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Yellow
Write-Host "  1. Edit .env file with your database credentials" -ForegroundColor White
Write-Host "  2. Set up PostgreSQL database and run migrations" -ForegroundColor White
Write-Host "  3. Configure ANDROID_HOME if building Android apps" -ForegroundColor White
Write-Host "  4. Run 'npm start' to start the server" -ForegroundColor White
Write-Host ""
Write-Host "Server configuration saved with SERVER_NUMBER=$ServerNumber" -ForegroundColor Green
Write-Host ""







