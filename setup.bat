@echo off
REM Smart Home Light Controller - Quick Start Script for Windows
REM This script installs dependencies and shows instructions to start the application

cls
echo ================================
echo Smart Home Light Controller
echo Quick Start Setup
echo ================================
echo.

REM Check if Node.js is installed
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [X] Node.js is not installed. Please install Node.js first.
    echo     Download from: https://nodejs.org/
    pause
    exit /b 1
)

echo [OK] Node.js is installed
node --version
echo.

REM Check npm
where npm >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [X] npm is not installed.
    pause
    exit /b 1
)

echo [OK] npm is installed
npm --version
echo.

REM Install root dependencies
echo [*] Installing root dependencies...
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [X] Failed to install root dependencies
    pause
    exit /b 1
)
echo [OK] Root dependencies installed
echo.

REM Install backend dependencies
echo [*] Installing backend dependencies...
cd backend
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [X] Failed to install backend dependencies
    cd ..
    pause
    exit /b 1
)
echo [OK] Backend dependencies installed
cd ..
echo.

REM Install frontend dependencies
echo [*] Installing frontend dependencies...
cd frontend
call npm install
if %ERRORLEVEL% NEQ 0 (
    echo [X] Failed to install frontend dependencies
    cd ..
    pause
    exit /b 1
)
echo [OK] Frontend dependencies installed
cd ..
echo.

REM Display success message
cls
echo ================================
echo [OK] Setup Complete!
echo ================================
echo.
echo To start the application, open TWO Command Prompts/PowerShell windows:
echo.
echo Command Prompt 1 - Backend Server:
echo   cd backend
echo   npm run dev
echo.
echo Command Prompt 2 - Frontend:
echo   cd frontend
echo   npm run dev
echo.
echo Then open your browser to: http://localhost:3000
echo.
echo For detailed instructions, see: SMART_HOME_LIGHT_SETUP.md
echo.
pause
