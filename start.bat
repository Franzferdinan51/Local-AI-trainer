@echo off
echo ========================================
echo    Local Model Trainer Startup Script
echo ========================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo ERROR: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo Node.js detected:
node --version
echo.

REM Check if package.json exists
if not exist "package.json" (
    echo ERROR: package.json not found in current directory
    echo Please run this script from the project root directory
    pause
    exit /b 1
)

REM Install dependencies if node_modules doesn't exist
if not exist "node_modules" (
    echo Installing dependencies...
    npm install
    if %errorlevel% neq 0 (
        echo ERROR: Failed to install dependencies
        pause
        exit /b 1
    )
    echo Dependencies installed successfully!
    echo.
)

REM Check for .env.local file
if not exist ".env.local" (
    echo Creating .env.local file...
    echo Please set your GEMINI_API_KEY in the .env.local file
    echo. > .env.local
    echo # Local Model Trainer Environment Variables >> .env.local
    echo GEMINI_API_KEY=your_gemini_api_key_here >> .env.local
    echo.
    echo .env.local file created. Please edit it to add your Gemini API key.
    echo Press any key to continue without API key (some features may not work)...
    pause >nul
) else (
    echo .env.local file found
)

REM Check if port 3000 is available
netstat -an | find ":3000" >nul 2>&1
if %errorlevel% equ 0 (
    echo WARNING: Port 3000 is already in use
    echo The application will try to use an available port
    echo.
)

echo Starting Local Model Trainer...
echo.
echo The application will be available at: http://localhost:3000
echo Press Ctrl+C to stop the server
echo.

REM Start the development server
npm run dev

if %errorlevel% neq 0 (
    echo.
    echo ERROR: Failed to start the development server
    pause
    exit /b 1
)

pause