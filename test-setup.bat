@echo off
REM Smart Home Light Controller - Testing & Diagnostics Script for Windows
REM This script helps verify the system is properly configured

setlocal enabledelayedexpansion

cls
echo ================================
echo Smart Home Light Controller
echo Testing and Diagnostics
echo ================================
echo.

REM Test 1: Check Node.js
echo [TEST 1] Checking Node.js Installation...
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo [FAIL] Node.js not installed
    pause
    exit /b 1
) else (
    for /f "tokens=*" %%i in ('node --version') do set NODE_VER=%%i
    for /f "tokens=*" %%i in ('npm --version') do set NPM_VER=%%i
    echo [PASS] Node.js !NODE_VER! found
    echo [PASS] npm !NPM_VER! found
)
echo.

REM Test 2: Check Backend Dependencies
echo [TEST 2] Checking Backend Dependencies...
if exist "backend\node_modules" (
    echo [PASS] Backend node_modules exist
) else (
    echo [FAIL] Backend node_modules missing. Run: cd backend ^& npm install
)
echo.

REM Test 3: Check Frontend Dependencies
echo [TEST 3] Checking Frontend Dependencies...
if exist "frontend\node_modules" (
    echo [PASS] Frontend node_modules exist
) else (
    echo [FAIL] Frontend node_modules missing. Run: cd frontend ^& npm install
)
echo.

REM Test 4: Check Arduino Firmware File
echo [TEST 4] Checking Arduino Firmware...
if exist "hardware\arduino_controller.ino" (
    echo [PASS] Arduino firmware file found
    for %%F in (hardware\arduino_controller.ino) do echo  File size: %%~zF bytes
) else (
    echo [FAIL] Arduino firmware file not found
)
echo.

REM Test 5: Check Backend Server Configuration
echo [TEST 5] Checking Backend Configuration...
findstr /M "LIGHT_ON\|LIGHT_OFF" backend\src\server.js >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [PASS] Light command handlers found
) else (
    echo [FAIL] Light command handlers not found
)

findstr /M "SerialPort" backend\src\server.js >nul 2>&1
if %ERRORLEVEL% EQU 0 (
    echo [PASS] Serial port module configured
) else (
    echo [FAIL] Serial port module not configured
)
echo.

REM Test 6: Check Frontend Component
echo [TEST 6] Checking Frontend Components...
if exist "frontend\src\components\SmartHomeLightController.js" (
    echo [PASS] SmartHomeLightController component found
    
    findstr /M "handleLightOn\|handleLightOff" frontend\src\components\SmartHomeLightController.js >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [PASS] Light control handlers found
    )
    
    findstr /M "SpeechRecognition" frontend\src\components\SmartHomeLightController.js >nul 2>&1
    if %ERRORLEVEL% EQU 0 (
        echo [PASS] Speech recognition implemented
    )
) else (
    echo [FAIL] SmartHomeLightController component not found
)
echo.

REM Test 7: Project Structure
echo [TEST 7] Checking Project Structure...
if exist "backend\src\server.js" (
    echo [PASS] Backend server found
)
if exist "frontend\src\App.js" (
    echo [PASS] Frontend app found
)
if exist "hardware\arduino_controller.ino" (
    echo [PASS] Arduino firmware found
)
echo.

REM Summary
cls
echo ================================
echo Test Summary
echo ================================
echo.
echo Next Steps:
echo 1. Ensure Arduino is connected via USB
echo 2. Upload firmware using Arduino IDE
echo 3. Note the COM port ^(e.g., COM7^)
echo 4. Open two Command Prompts/PowerShell windows
echo.
echo   Window 1 - Backend:
echo   cd backend
echo   npm run dev
echo.
echo   Window 2 - Frontend:
echo   cd frontend
echo   npm run dev
echo.
echo 5. Open http://localhost:3000 in your browser
echo.
echo For detailed help, see: SMART_HOME_LIGHT_SETUP.md
echo.
pause
