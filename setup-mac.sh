#!/bin/bash
# SmartDriveSuite Server Setup Script for macOS
# This script sets up the complete server environment on a new macOS machine

set -e  # Exit on error

SERVER_NUMBER="${1:-1}"
SKIP_ANDROID="${2:-false}"

echo "============================================="
echo "SmartDriveSuite Server Setup (macOS)"
echo "Server Number: $SERVER_NUMBER"
echo "============================================="
echo ""

# Function to print colored output
print_step() {
    echo -e "\033[0;32m[$1] $2\033[0m"
}

print_error() {
    echo -e "\033[0;31mError: $1\033[0m"
}

print_warning() {
    echo -e "\033[0;33mWarning: $1\033[0m"
}

# Check for Homebrew
print_step "0/10" "Checking for Homebrew..."
if ! command -v brew &> /dev/null; then
    print_warning "Homebrew not found. Installing Homebrew..."
    /bin/bash -c "$(curl -fsSL https://raw.githubusercontent.com/Homebrew/install/HEAD/install.sh)"
    echo ""
else
    echo "Homebrew installed: $(brew --version | head -n 1)"
fi

# Step 1: Check and install Node.js
print_step "1/10" "Checking Node.js installation..."
if ! command -v node &> /dev/null; then
    print_warning "Node.js not found. Installing Node.js 18..."
    brew install node@18
    brew link node@18 --force --overwrite
else
    NODE_VERSION=$(node --version)
    echo "Node.js version: $NODE_VERSION"
fi

# Step 2: Check and install PostgreSQL
print_step "2/10" "Checking PostgreSQL installation..."
if ! command -v psql &> /dev/null; then
    print_warning "PostgreSQL not found. Installing PostgreSQL..."
    brew install postgresql@14
    brew services start postgresql@14
else
    PG_VERSION=$(psql --version)
    echo "PostgreSQL version: $PG_VERSION"
fi

# Step 3: Check and install Python 3
print_step "3/10" "Checking Python installation..."
if ! command -v python3 &> /dev/null; then
    print_warning "Python 3 not found. Installing Python 3..."
    brew install python3
else
    PYTHON_VERSION=$(python3 --version)
    echo "Python version: $PYTHON_VERSION"
fi

# Install poppler for PDF processing
if ! command -v pdftoppm &> /dev/null; then
    print_warning "Poppler not found. Installing poppler..."
    brew install poppler
fi

# Step 4: Install npm dependencies
print_step "4/10" "Installing Node.js dependencies..."
npm install
if [ $? -ne 0 ]; then
    print_error "Failed to install dependencies."
    exit 1
fi
echo "Dependencies installed successfully."

# Step 5: Setup Python virtual environment
print_step "5/10" "Setting up Python virtual environment..."
if [ -d "pdf_converter_env" ]; then
    print_warning "Python virtual environment already exists."
else
    python3 -m venv pdf_converter_env
    echo "Virtual environment created."
fi

# Activate and install Python dependencies
source pdf_converter_env/bin/activate
pip install --upgrade pip --quiet
pip install pdf2image pillow --quiet
deactivate
echo "Python dependencies installed successfully."

# Step 6: Setup Android build environment (if not skipped)
if [ "$SKIP_ANDROID" != "true" ]; then
    print_step "6/10" "Checking Android build environment..."
    
    # Check for Java JDK
    if ! command -v java &> /dev/null; then
        print_warning "Java JDK not found. Installing JDK 11..."
        brew install openjdk@11
        sudo ln -sfn /opt/homebrew/opt/openjdk@11/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-11.jdk
    else
        JAVA_VERSION=$(java -version 2>&1 | head -n 1)
        echo "Java installed: $JAVA_VERSION"
    fi
    
    # Check for Android SDK
    if [ -z "$ANDROID_HOME" ]; then
        print_warning "ANDROID_HOME not set. Please configure Android SDK:"
        echo "  1. Install Android Studio from https://developer.android.com/studio"
        echo "  2. Open Android Studio and install SDK Platform 34"
        echo "  3. Add to ~/.zshrc: export ANDROID_HOME=/Users/\$USER/Library/Android/sdk"
    else
        echo "Android SDK found at: $ANDROID_HOME"
    fi
fi

# Step 7: Create .env file
print_step "7/10" "Setting up environment configuration..."
if [ ! -f ".env" ]; then
    echo "Creating .env file from template..."
    
    # Generate a random JWT secret
    JWT_SECRET=$(openssl rand -hex 32)
    
    cat > .env << EOF
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_NAME=smartdrivesuite
DB_USER=postgres
DB_PASSWORD=your_password_here

# Server Configuration
PORT=3003
NODE_ENV=production

# JWT Secret
JWT_SECRET=$JWT_SECRET

# Broadcast Configuration
BROADCAST_PORT=45000

# Server Identifier
SERVER_NUMBER=$SERVER_NUMBER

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
EOF
    
    print_warning ".env file created. IMPORTANT: Edit .env and set your database password!"
else
    echo ".env file already exists."
fi

# Step 8: Create necessary directories
print_step "8/10" "Creating necessary directories..."
DIRECTORIES=("uploads" "logs" "instructorMobiApp/app/build" "instructorMobiApp/build")
for dir in "${DIRECTORIES[@]}"; do
    if [ ! -d "$dir" ]; then
        mkdir -p "$dir"
        echo "Created: $dir"
    fi
done
echo "Directories created."

# Step 9: Setup database
print_step "9/10" "Setting up database instructions..."
echo "Please ensure PostgreSQL is running and create the database manually:"
echo "  1. Run: createdb smartdrivesuite"
echo "  2. Or use psql: psql postgres -c 'CREATE DATABASE smartdrivesuite;'"
echo "  3. Run migrations from ./migrations/ directory"
echo ""

# Final verification
echo "Running final verification..."
ISSUES=0

if [ ! -d "node_modules" ]; then
    print_error "Node modules not found"
    ISSUES=$((ISSUES + 1))
fi

if [ ! -f ".env" ]; then
    print_error ".env file not found"
    ISSUES=$((ISSUES + 1))
fi

if [ $ISSUES -eq 0 ]; then
    echo "All checks passed!"
fi

echo ""
echo "============================================="
echo "Setup Complete!"
echo "============================================="
echo ""
echo "Next steps:"
echo "  1. Edit .env file with your database credentials"
echo "  2. Set up PostgreSQL database and run migrations"
echo "  3. Configure ANDROID_HOME if building Android apps"
echo "  4. Run 'npm start' to start the server"
echo ""
echo "Server configuration saved with SERVER_NUMBER=$SERVER_NUMBER"
echo ""







