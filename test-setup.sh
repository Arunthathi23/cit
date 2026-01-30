#!/bin/bash
# Smart Home Light Controller - Testing & Diagnostics Script
# This script helps verify the system is properly configured

echo "================================"
echo "Smart Home Light Controller"
echo "Testing & Diagnostics"
echo "================================"
echo ""

# Color codes
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Test 1: Check Node.js
echo -e "${YELLOW}[TEST 1]${NC} Checking Node.js Installation..."
if command -v node &> /dev/null; then
    NODE_VERSION=$(node --version)
    NPM_VERSION=$(npm --version)
    echo -e "${GREEN}✓ Node.js ${NODE_VERSION} found${NC}"
    echo -e "${GREEN}✓ npm ${NPM_VERSION} found${NC}"
else
    echo -e "${RED}✗ Node.js not installed${NC}"
    exit 1
fi
echo ""

# Test 2: Check Backend Dependencies
echo -e "${YELLOW}[TEST 2]${NC} Checking Backend Dependencies..."
if [ -d "backend/node_modules" ]; then
    echo -e "${GREEN}✓ Backend node_modules exist${NC}"
else
    echo -e "${RED}✗ Backend node_modules missing. Run: cd backend && npm install${NC}"
fi
echo ""

# Test 3: Check Frontend Dependencies
echo -e "${YELLOW}[TEST 3]${NC} Checking Frontend Dependencies..."
if [ -d "frontend/node_modules" ]; then
    echo -e "${GREEN}✓ Frontend node_modules exist${NC}"
else
    echo -e "${RED}✗ Frontend node_modules missing. Run: cd frontend && npm install${NC}"
fi
echo ""

# Test 4: Check Arduino Firmware File
echo -e "${YELLOW}[TEST 4]${NC} Checking Arduino Firmware..."
if [ -f "hardware/arduino_controller.ino" ]; then
    echo -e "${GREEN}✓ Arduino firmware file found${NC}"
    echo "  File size: $(wc -c < hardware/arduino_controller.ino) bytes"
else
    echo -e "${RED}✗ Arduino firmware file not found${NC}"
fi
echo ""

# Test 5: Check Backend Server Configuration
echo -e "${YELLOW}[TEST 5]${NC} Checking Backend Configuration..."
if grep -q "LIGHT_ON\|LIGHT_OFF" backend/src/server.js; then
    echo -e "${GREEN}✓ Light command handlers found in server.js${NC}"
else
    echo -e "${RED}✗ Light command handlers not found${NC}"
fi

if grep -q "SerialPort" backend/src/server.js; then
    echo -e "${GREEN}✓ Serial port module configured${NC}"
else
    echo -e "${RED}✗ Serial port module not configured${NC}"
fi
echo ""

# Test 6: Check Frontend Component
echo -e "${YELLOW}[TEST 6]${NC} Checking Frontend Components..."
if [ -f "frontend/src/components/SmartHomeLightController.js" ]; then
    echo -e "${GREEN}✓ SmartHomeLightController component found${NC}"
    
    if grep -q "handleLightOn\|handleLightOff" frontend/src/components/SmartHomeLightController.js; then
        echo -e "${GREEN}✓ Light control handlers found${NC}"
    fi
    
    if grep -q "SpeechRecognition" frontend/src/components/SmartHomeLightController.js; then
        echo -e "${GREEN}✓ Speech recognition implemented${NC}"
    fi
else
    echo -e "${RED}✗ SmartHomeLightController component not found${NC}"
fi
echo ""

# Test 7: Check if Backend can Start
echo -e "${YELLOW}[TEST 7]${NC} Testing Backend Server Startup..."
echo "  (Starting server in background for 5 seconds...)"
cd backend
timeout 5 npm run dev &>/tmp/backend_test.log &
BACKEND_PID=$!
sleep 3

# Check if server is running
if kill -0 $BACKEND_PID 2>/dev/null; then
    echo -e "${GREEN}✓ Backend server starts successfully${NC}"
    
    # Try to connect
    if curl -s http://localhost:5000/api/health | grep -q "OK"; then
        echo -e "${GREEN}✓ Backend API responding at http://localhost:5000${NC}"
    else
        echo -e "${YELLOW}⚠ Backend API not responding (may still be starting)${NC}"
    fi
else
    echo -e "${RED}✗ Backend server failed to start${NC}"
    echo "  Check logs in /tmp/backend_test.log"
fi

# Clean up
kill $BACKEND_PID 2>/dev/null
cd ..
echo ""

# Test 8: System Information
echo -e "${YELLOW}[TEST 8]${NC} System Information..."
echo "  Platform: $(uname -s)"
echo "  Hostname: $(hostname)"

# Try to detect Arduino ports
if command -v python3 &> /dev/null; then
    echo "  Checking for Arduino COM ports..."
    python3 -c "
import subprocess
try:
    result = subprocess.run(['ls', '/dev/'], capture_output=True, text=True)
    ports = [line for line in result.stdout.split('\n') if 'ttyUSB' in line or 'ttyACM' in line or 'cu.usbserial' in line]
    if ports:
        print('    Found potential Arduino ports:', ports)
    else:
        print('    No obvious Arduino ports detected')
except:
    pass
" 2>/dev/null
else
    echo "  (Python3 not available for port detection)"
fi
echo ""

# Summary
echo "================================"
echo "Test Summary"
echo "================================"
echo ""
echo "Next Steps:"
echo "1. Ensure Arduino is connected via USB"
echo "2. Upload firmware using Arduino IDE"
echo "3. Note the COM port (e.g., COM7)"
echo "4. Start backend: cd backend && npm run dev"
echo "5. Start frontend: cd frontend && npm run dev"
echo "6. Open http://localhost:3000 in your browser"
echo ""
echo "For detailed help, see: SMART_HOME_LIGHT_SETUP.md"
echo ""
