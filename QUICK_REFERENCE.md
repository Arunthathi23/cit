# Smart Home Light Controller - Quick Reference & Troubleshooting

## 🚀 Quick Start (3 Steps)

### Step 1: Install Dependencies
```bash
# Run once from the root directory
npm install
cd backend && npm install
cd ../frontend && npm install
cd ..
```

### Step 2: Start Services (Two Terminals)

**Terminal 1 - Backend:**
```bash
cd backend
npm run dev
```
✓ Should show: `Server is running on port 5000`

**Terminal 2 - Frontend:**
```bash
cd frontend
npm run dev
```
✓ Should show: `Compiled successfully!`

### Step 3: Open Browser
Navigate to: **http://localhost:3000**

---

## 📋 Command Quick Reference

### API Endpoints

| Endpoint | Method | Purpose |
|----------|--------|---------|
| `/api/health` | GET | Server health check |
| `/api/light/status` | GET | Arduino connection status |
| `/api/light/info` | GET | Available COM ports |
| `/api/light/command` | POST | Send direct command |
| `/api/light/speech` | POST | Process speech input |
| `/api/light/text` | POST | Process text input |

### Valid Commands

```
LIGHT_ON   → Turns light ON (sends "LIGHT_ON\n" to Arduino)
LIGHT_OFF  → Turns light OFF (sends "LIGHT_OFF\n" to Arduino)
```

### Example cURL Requests

```bash
# Turn ON
curl -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_ON"}'

# Turn OFF
curl -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_OFF"}'

# Speech
curl -X POST http://localhost:5000/api/light/speech \
  -H "Content-Type: application/json" \
  -d '{"speechText":"light on"}'

# Text
curl -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"turn off the light"}'
```

---

## 🔍 Recognized Phrases

### Speech & Text Recognition

**LIGHT_ON Recognition:**
- "light on"
- "turn on the light"
- "turn the light on"
- "switch on the light"
- "turn on light"
- "switch on light"
- "on"

**LIGHT_OFF Recognition:**
- "light off"
- "turn off the light"
- "turn the light off"
- "switch off the light"
- "turn off light"
- "switch off light"
- "off"

---

## ⚠️ Common Issues & Fixes

### Issue 1: Arduino Not Detected

**Symptom:** Status shows "Disconnected" or "Arduino port not connected"

**Quick Fixes:**
```bash
# 1. Check USB connection physically

# 2. Verify Arduino is in Device Manager/System Report
#    Windows: Device Manager → COM & LPT ports
#    Mac: System Report → USB

# 3. Check if Arduino IDE can see it
#    Tools → Port (should show your Arduino)

# 4. Restart backend server (it auto-detects on startup)
```

### Issue 2: "Connection refused" or "Cannot connect to localhost:5000"

**Quick Fixes:**
```bash
# 1. Make sure backend is running
#    cd backend && npm run dev

# 2. Check if port 5000 is in use
#    Windows: netstat -ano | findstr :5000
#    Mac/Linux: lsof -i :5000
#    If in use, kill process or use different port

# 3. Check firewall isn't blocking port 5000
```

### Issue 3: Serial Port Timeout/Communication Error

**Quick Fixes:**
```bash
# 1. Reset Arduino
#    Disconnect USB, wait 2 seconds, reconnect

# 2. Check baud rate is 9600
#    Arduino IDE → Tools → Serial Monitor → Set to 9600

# 3. Verify Arduino firmware is uploaded
#    Should see LED flash 4 times on startup

# 4. Check serial port isn't open elsewhere
#    Close Arduino IDE Serial Monitor if open
```

### Issue 4: Speech Recognition Not Working

**Quick Fixes:**
```
1. Use Chrome or Firefox (best support)
2. Check microphone permission in browser settings
3. Click microphone button to start listening
4. Speak clearly and wait for recognition
5. Check browser console for errors (F12 → Console)
```

### Issue 5: LED Not Turning On/Off

**Quick Fixes:**
1. Check LED is properly connected to pin 13 (or configured pin)
2. Verify LED polarity (long leg to pin, short to GND)
3. Check 220Ω resistor is in place (if external LED)
4. Verify Arduino firmware uploaded correctly
5. Check Arduino Serial Monitor for incoming commands:
   - Open Arduino IDE → Tools → Serial Monitor
   - Set baud rate to 9600
   - Send command from API
   - Should see `LIGHT_ON` or `LIGHT_OFF` arrive

---

## 🔌 Hardware Setup

### Simple Setup (Built-in LED on Pin 13)
```
Arduino Pin 13 ──→ LED exists on board
GND ──────────────→ Power Ground
(No external components needed)
```

### External LED Setup (Pin 2 or other)
```
Arduino Pin ──→ [220Ω Resistor] ──→ [LED Anode (+)]
                                         ↓
Arduino GND ──────────────────────→ [LED Cathode (-)]
```

### To Switch to External LED:
1. Edit: `hardware/arduino_controller.ino`
2. Change: `const int LED_PIN = 13;` to `const int LED_PIN = 2;`
3. Re-upload to Arduino

---

## 📊 Debugging Checklist

```
□ Arduino physically connected via USB
□ Arduino appears in Device Manager
□ Arduino firmware uploaded (LED flashed 4x)
□ Backend running (shows "Server is running on port 5000")
□ Frontend running (shows "Compiled successfully")
□ Browser shows Arduino Connected status
□ Button clicks produce success messages
□ Serial command appears in backend console
□ Arduino LED responds to command
□ No errors in browser console (F12)
□ No errors in backend terminal
```

---

## 📁 File Locations

```
Project Root/
├── backend/src/server.js          ← Backend API & serial code
├── frontend/src/components/
│   └── SmartHomeLightController.js ← React UI component
├── hardware/arduino_controller.ino ← Arduino firmware
├── SMART_HOME_LIGHT_SETUP.md      ← Full setup guide
├── API_TESTING_GUIDE.md           ← API reference
└── QUICK_REFERENCE.md             ← This file
```

---

## 🎯 Port Configuration

| Service | Port | URL | Purpose |
|---------|------|-----|---------|
| Frontend | 3000 | http://localhost:3000 | React app |
| Backend | 5000 | http://localhost:5000 | API server |
| Arduino | COM7 | 9600 baud | Serial communication |

**Note:** Port numbers can be changed in `.env` file

---

## 📞 Getting Help

### Check Logs

**Backend Logs:**
- Terminal running `npm run dev` in backend folder
- Look for: `Arduino says:`, `Sending to Arduino`, `Error`

**Frontend Logs:**
- Browser console (F12 → Console tab)
- Look for: API errors, connection issues

**Arduino Logs:**
- Arduino IDE → Tools → Serial Monitor (9600 baud)
- Look for: Incoming commands, echoed responses

### Common Log Messages

```
✓ Good:
  "Serial Port COM7 Opened"
  "Arduino says: ACK: LIGHT_ON"
  "Compiled successfully!"
  "Server is running on port 5000"

✗ Bad:
  "Arduino port not connected"
  "Error: ENOENT: no such file or directory"
  "Failed to connect to localhost"
  "Speech error"
```

---

## 🔄 Restart Procedures

### Quick Restart (Recommended)
1. Kill both services (Ctrl+C in both terminals)
2. Wait 3 seconds
3. Start backend first: `cd backend && npm run dev`
4. Then start frontend: `cd frontend && npm run dev`
5. Refresh browser page

### Full Restart (If Quick Doesn't Work)
```bash
# 1. Kill all processes
#    Windows: Close all terminal windows
#    Mac/Linux: killall node

# 2. Delete cache
#    rm -rf backend/node_modules
#    rm -rf frontend/node_modules
#    rm backend/speech_command_system.db

# 3. Reinstall
#    npm install (from root)
#    cd backend && npm install
#    cd ../frontend && npm install

# 4. Start fresh
#    (Follow Quick Start steps above)
```

### Arduino Reset
```
1. Disconnect USB cable
2. Wait 2 seconds
3. Reconnect USB cable
4. Wait for LED to flash (indicates ready)
5. Restart backend if it was running
```

---

## 🧪 Quick Tests

### Test 1: API Health
```bash
curl http://localhost:5000/api/health
```
Should return: `{"status":"OK"...}`

### Test 2: Arduino Status
```bash
curl http://localhost:5000/api/light/status
```
Should show: `"connected": true`

### Test 3: Send Command
```bash
curl -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_ON"}'
```
Should show: `"success": true` and LED turns on

---

## 📚 Documentation Files

1. **SMART_HOME_LIGHT_SETUP.md** - Complete setup & installation guide
2. **API_TESTING_GUIDE.md** - Detailed API documentation & examples
3. **QUICK_REFERENCE.md** - This file (quick lookup reference)
4. **README.md** - Project overview
5. **hardware/README.md** - Arduino hardware guide

---

## 🎓 Key Concepts

### Serial Communication Flow
```
User Input → API Endpoint → Normalize Command → 
Arduino Serial Write → Arduino Processes → LED Changes
```

### Supported Input Methods
1. **Buttons**: Direct click → LIGHT_ON/LIGHT_OFF
2. **Text**: Type & submit → Normalized → LIGHT_ON/LIGHT_OFF
3. **Speech**: Microphone → Recognition → Normalized → LIGHT_ON/LIGHT_OFF

### Command Normalization
- All inputs converted to exactly: `LIGHT_ON` or `LIGHT_OFF`
- Appended with newline: `LIGHT_ON\n` (sent to Arduino)
- Arduino echoes acknowledgment: `ACK: LIGHT_ON\n`

---

## 💡 Pro Tips

1. **Use Serial Monitor for debugging**
   - Arduino IDE → Tools → Serial Monitor
   - Baud rate: 9600
   - Watch incoming commands in real-time

2. **Check Ports with PowerShell**
   ```powershell
   [System.IO.Ports.SerialPort]::GetPortNames()
   ```

3. **Use cURL for API testing**
   - Faster than manual UI clicks
   - Good for debugging server logic

4. **Keep terminals open**
   - Makes it easy to see error messages
   - Helpful for real-time debugging

5. **Backup your Arduino code**
   - Save your modified `arduino_controller.ino`
   - Keeps custom pin configurations

---

## 📞 Support Resources

- **Arduino Official Docs**: https://www.arduino.cc/reference/en/
- **Node.js Serial Port**: https://serialport.io/docs/
- **React Documentation**: https://react.dev
- **Browser Web Speech API**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API

---

## ✅ Pre-Deployment Checklist

Before putting system in production:

- [ ] Arduino firmware tested and working
- [ ] All three input methods tested (buttons, text, speech)
- [ ] Error handling verified
- [ ] Serial communication stable under load
- [ ] Database initialized and no errors
- [ ] Frontend responsive on target devices
- [ ] Speech recognition tested in quiet environment
- [ ] Network connectivity stable
- [ ] Backup of all configurations saved
- [ ] Emergency stop mechanism tested

---

**Last Updated:** January 30, 2026  
**Version:** 1.0  
**Status:** Production Ready

