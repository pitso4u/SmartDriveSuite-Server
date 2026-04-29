# SmartDriveSuite Multi-Server Deployment Guide

This guide helps you deploy the SmartDriveSuite server on multiple machines for redundancy and load distribution.

## Overview

The SmartDriveSuite consists of:
- **Backend Server**: Node.js/Express API with PostgreSQL database
- **Admin Web App**: React-based admin interface
- **Instructor Mobile App**: Android application for driving instructors
- **PDF Converter**: Python-based document conversion service

## Prerequisites

Each server needs:
- Operating System: Windows 10+, Ubuntu 20.04+, or macOS 10.15+
- RAM: Minimum 4GB (8GB recommended)
- Storage: 20GB free space
- Network: Connection to shared database (if using central DB)

## Quick Setup

### Windows

1. Open PowerShell as Administrator
2. Navigate to project directory
3. Run setup script:
```powershell
.\setup-windows.ps1 -ServerNumber 1
```

For servers 2, 3, and 4:
```powershell
.\setup-windows.ps1 -ServerNumber 2
.\setup-windows.ps1 -ServerNumber 3
.\setup-windows.ps1 -ServerNumber 4
```

### Linux (Ubuntu/Debian)

1. Make script executable:
```bash
chmod +x setup-linux.sh
```

2. Run setup script:
```bash
./setup-linux.sh 1
```

For servers 2, 3, and 4:
```bash
./setup-linux.sh 2
./setup-linux.sh 3
./setup-linux.sh 4
```

### macOS

1. Make script executable:
```bash
chmod +x setup-mac.sh
```

2. Run setup script:
```bash
./setup-mac.sh 1
```

For servers 2, 3, and 4:
```bash
./setup-mac.sh 2
./setup-mac.sh 3
./setup-mac.sh 4
```

## Manual Setup Steps

If the automated scripts don't work, follow these manual steps:

### 1. Install Node.js

**Windows:**
- Download from https://nodejs.org/
- Install Node.js 18+ and npm

**Linux:**
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

**macOS:**
```bash
brew install node@18
```

### 2. Install PostgreSQL

**Windows:**
- Download from https://www.postgresql.org/download/windows/
- Use installer with default settings
- Note the postgres user password

**Linux:**
```bash
sudo apt-get update
sudo apt-get install -y postgresql postgresql-contrib
sudo systemctl start postgresql
sudo systemctl enable postgresql
```

**macOS:**
```bash
brew install postgresql@14
brew services start postgresql@14
```

### 3. Install Python 3

**Windows:**
- Download from https://www.python.org/downloads/
- Install Python 3.11+
- Check "Add Python to PATH"

**Linux:**
```bash
sudo apt-get install -y python3 python3-pip python3-venv
sudo apt-get install -y poppler-utils  # For PDF processing
```

**macOS:**
```bash
brew install python3 poppler
```

### 4. Install Project Dependencies

```bash
npm install
```

### 5. Setup Python Virtual Environment

```bash
# Windows
python -m venv pdf_converter_env
.\pdf_converter_env\Scripts\Activate.ps1
pip install --upgrade pip
pip install pdf2image pillow

# Linux/macOS
python3 -m venv pdf_converter_env
source pdf_converter_env/bin/activate
pip install --upgrade pip
pip install pdf2image pillow
deactivate
```

### 6. Configure Environment

1. Copy `.env.example` to `.env` (or create manually)
2. Edit `.env` with your settings:
```env
# Database Configuration
DB_HOST=localhost  # Use your database host
DB_PORT=5432
DB_NAME=smartdrivesuite
DB_USER=postgres
DB_PASSWORD=your_secure_password

# Server Configuration
PORT=3003
NODE_ENV=production

# JWT Secret (generate a secure random string)
JWT_SECRET=your_long_random_secret_here

# Broadcast Configuration
BROADCAST_PORT=45000

# Server Identifier
SERVER_NUMBER=1  # Unique for each server

# Other settings...
```

Generate JWT secret:
- **Windows**: `powershell -Command "[guid]::NewGuid()"`
- **Linux/macOS**: `openssl rand -hex 32`

### 7. Setup Database

Create database:

```bash
# Windows (psql)
psql -U postgres
CREATE DATABASE smartdrivesuite;

# Linux/macOS
sudo -u postgres psql
CREATE DATABASE smartdrivesuite;
\q
```

Run migrations:
```bash
# Check available migrations
ls migrations/

# Run specific migrations as needed
node migrations/create_learners_license_info.js
# ... etc
```

### 8. Create Required Directories

```bash
mkdir -p uploads logs instructorMobiApp/app/build instructorMobiApp/build
```

### 9. Setup Android Build (Optional)

Only needed if building the mobile app:

1. Install Android Studio: https://developer.android.com/studio
2. Open Android Studio
3. Install SDK Platform 34
4. Set ANDROID_HOME environment variable:

**Windows:**
```
ANDROID_HOME=C:\Users\YourUsername\AppData\Local\Android\Sdk
```

**Linux/macOS:**
Add to `~/.bashrc` or `~/.zshrc`:
```bash
export ANDROID_HOME=$HOME/Android/Sdk
export PATH=$PATH:$ANDROID_HOME/tools:$ANDROID_HOME/platform-tools
```

## Network Configuration

### Single Database Setup

All servers connect to one PostgreSQL database:

```
Server 1 (3003) ─┐
Server 2 (3004) ─┤
Server 3 (3005) ─┼──> PostgreSQL Database
Server 4 (3006) ─┘
```

**Configuration:**
- Server 1: PORT=3003, SERVER_NUMBER=1
- Server 2: PORT=3004, SERVER_NUMBER=2
- Server 3: PORT=3005, SERVER_NUMBER=3
- Server 4: PORT=3006, SERVER_NUMBER=4
- All use same DB_HOST, DB_NAME, DB_USER, DB_PASSWORD

### Load Balancing Setup

Use a load balancer (nginx, HAProxy, or cloud LB) to distribute traffic:

```
Users ──> Load Balancer (80/443) ──> Server 1 (3003)
                               └──> Server 2 (3004)
                               └──> Server 3 (3005)
                               └──> Server 4 (3006) ──> PostgreSQL
```

**Nginx Configuration Example:**
```nginx
upstream smartdrivesuite {
    least_conn;
    server 192.168.1.10:3003;
    server 192.168.1.11:3004;
    server 192.168.1.12:3005;
    server 192.168.1.13:3006;
}

server {
    listen 80;
    server_name your-domain.com;

    location / {
        proxy_pass http://smartdrivesuite;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_cache_bypass $http_upgrade;
    }
}
```

## Starting the Servers

### Development Mode

```bash
npm start
```

### Production Mode

**Using PM2 (Recommended):**
```bash
npm install -g pm2
pm2 start server.js --name smartdrivesuite
pm2 startup
pm2 save
```

**Using systemd (Linux):**
```bash
sudo nano /etc/systemd/system/smartdrivesuite.service
```

Add:
```ini
[Unit]
Description=SmartDriveSuite Server
After=network.target postgresql.service

[Service]
Type=simple
User=your-user
WorkingDirectory=/path/to/SmartDriveSuite/Server
ExecStart=/usr/bin/node server.js
Restart=on-failure

[Install]
WantedBy=multi-user.target
```

Start service:
```bash
sudo systemctl daemon-reload
sudo systemctl enable smartdrivesuite
sudo systemctl start smartdrivesuite
```

## Verification

Test each server:

```bash
# Check if server is running
curl http://localhost:3003/api/health

# Check database connection
curl http://localhost:3003/api/learners

# Check server number
grep SERVER_NUMBER .env
```

## Troubleshooting

### Database Connection Errors

```bash
# Test PostgreSQL connection
psql -h localhost -U postgres -d smartdrivesuite

# Check PostgreSQL is running
# Windows:
Get-Service postgresql*

# Linux:
sudo systemctl status postgresql

# macOS:
brew services list
```

### Port Already in Use

```bash
# Windows
netstat -ano | findstr :3003

# Linux/macOS
lsof -i :3003

# Kill process and restart
```

### Missing Dependencies

```bash
# Reinstall Node modules
rm -rf node_modules package-lock.json
npm install

# Reinstall Python dependencies
rm -rf pdf_converter_env
python3 -m venv pdf_converter_env
source pdf_converter_env/bin/activate  # Windows: .\pdf_converter_env\Scripts\Activate.ps1
pip install -r requirements.txt
```

### Android Build Issues

```bash
# Set ANDROID_HOME
export ANDROID_HOME=/path/to/android/sdk

# Check Gradle
cd instructorMobiApp
./gradlew --version  # Linux/macOS
gradlew.bat --version  # Windows

# Clean and rebuild
./gradlew clean
./gradlew build
```

## Security Checklist

- [ ] Change all default passwords
- [ ] Generate strong JWT_SECRET for each server
- [ ] Use environment variables for sensitive data
- [ ] Enable HTTPS in production
- [ ] Configure firewall rules
- [ ] Regularly update dependencies
- [ ] Enable PostgreSQL SSL connections
- [ ] Set up database backups
- [ ] Configure rate limiting
- [ ] Enable CORS only for trusted domains

## Backup and Recovery

### Database Backup

```bash
# Windows
pg_dump -U postgres smartdrivesuite > backup_$(date +%Y%m%d).sql

# Linux/macOS
sudo -u postgres pg_dump smartdrivesuite > backup_$(date +%Y%m%d).sql
```

### Restore Database

```bash
# Windows
psql -U postgres smartdrivesuite < backup_20240101.sql

# Linux/macOS
sudo -u postgres psql smartdrivesuite < backup_20240101.sql
```

### Automated Backups (Linux)

```bash
sudo crontab -e
```

Add:
```cron
0 2 * * * sudo -u postgres pg_dump smartdrivesuite > /backups/smartdrivesuite_$(date +\%Y\%m\%d).sql
```

## Monitoring

### Log Files

```bash
# Application logs
tail -f logs/combined.log

# Error logs
tail -f logs/error.log

# System logs
journalctl -u smartdrivesuite -f  # systemd
```

### Health Checks

Create monitoring script:
```bash
#!/bin/bash
response=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:3003/api/health)
if [ "$response" != "200" ]; then
    echo "Server down! Restarting..."
    pm2 restart smartdrivesuite  # or systemctl restart smartdrivesuite
fi
```

## Support

For issues or questions:
1. Check logs for error messages
2. Review this deployment guide
3. Check GitHub issues
4. Contact development team

## Next Steps

After deployment:
1. Test all API endpoints
2. Configure load balancer
3. Set up monitoring
4. Schedule backups
5. Configure SSL certificates
6. Test failover scenarios







