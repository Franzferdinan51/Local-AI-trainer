#!/bin/bash

echo "========================================"
echo "   Local Model Trainer Startup Script"
echo "========================================"
echo ""

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi

echo "Node.js detected:"
node --version
echo ""

# Check if npm is installed
if ! command -v npm &> /dev/null; then
    echo "ERROR: npm is not installed"
    echo "Please install npm (usually comes with Node.js)"
    exit 1
fi

echo "npm detected:"
npm --version
echo ""

# Check if package.json exists
if [ ! -f "package.json" ]; then
    echo "ERROR: package.json not found in current directory"
    echo "Please run this script from the project root directory"
    exit 1
fi

# Install dependencies if node_modules doesn't exist
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "ERROR: Failed to install dependencies"
        exit 1
    fi
    echo "Dependencies installed successfully!"
    echo ""
fi

# Check for .env.local file
if [ ! -f ".env.local" ]; then
    echo "Creating .env.local file..."
    cat > .env.local << EOF
# Local Model Trainer Environment Variables
GEMINI_API_KEY=your_gemini_api_key_here
EOF
    echo ""
    echo ".env.local file created. Please edit it to add your Gemini API key:"
    echo "  nano .env.local"
    echo ""
    echo "Press Enter to continue without API key (some features may not work)..."
    read -r
else
    echo ".env.local file found"
fi

# Check if port 3000 is available
if lsof -Pi :3000 -sTCP:LISTEN -t >/dev/null 2>&1; then
    echo "WARNING: Port 3000 is already in use"
    echo "The application will try to use an available port"
    echo ""
fi

echo "Starting Local Model Trainer..."
echo ""
echo "The application will be available at: http://localhost:3000"
echo "Press Ctrl+C to stop the server"
echo ""

# Start the development server
npm run dev

if [ $? -ne 0 ]; then
    echo ""
    echo "ERROR: Failed to start the development server"
    exit 1
fi