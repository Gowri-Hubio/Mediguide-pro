@echo off
REM Quick start script for the authentication system (Windows)

echo.
echo 🔐 MediGuide Authentication System - Quick Start
echo ================================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo ❌ Node.js is not installed. Please install Node.js v16+.
    exit /b 1
)

echo ✅ Node.js version:
node --version
echo.

REM Backend setup
echo 📦 Setting up Backend...
cd auth
call npm install

echo.
echo ⚠️  Please configure .env file:
echo    - Copy .env.example to .env
echo    - Set DB_HOST, DB_USER, DB_PASSWORD
echo    - Set EMAIL_USER and EMAIL_PASSWORD (Gmail)
echo.

REM Frontend setup
echo 📦 Setting up Frontend...
cd ..\auth-ui
call npm install

echo.
echo ✅ Setup complete!
echo.
echo 🚀 To start the system:
echo    Terminal 1: cd auth ^&^& npm run dev
echo    Terminal 2: cd auth-ui ^&^& npm run dev
echo.
echo 🌐 Access the app:
echo    Frontend: http://localhost:3001
echo    Backend:  http://localhost:5001
echo.
pause
