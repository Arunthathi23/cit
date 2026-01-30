# Smart Home Light Controller - Setup & Testing Guide

## 📋 Overview

This is a complete smart home light controller application that communicates with an Arduino over a serial COM port at 9600 baud. The system supports three input methods:
- **Speech commands** (microphone)
- **Text input** (manual typing)
- **Button clicks** (ON/OFF controls)

All inputs are normalized and converted to serial commands that control the light via Arduino.

---

## 🏗️ Architecture

```
User Action (Speech / Text / Click)
    ↓
Command Normalization (Backend)
    ↓
Serial Command ("LIGHT_ON\n" or "LIGHT_OFF\n")
    ↓
Arduino Serial Port (COM7 @ 9600 baud)
    ↓
Hardware Action (LED/Relay)
```

### Component Overview

| Component | Technology | Purpose |
|-----------|-----------|---------|
| **Frontend** | React 18 + Tailwind CSS | Web UI for speech, text, and button controls |
| **Backend** | Node.js + Express | Serial communication handler & API server |
| **Hardware** | Arduino | LED/Relay control via serial commands |

---

## 🔧 Prerequisites

### Hardware Requirements
- **Arduino Board** (Uno, Nano, or compatible)
- **LED** (or relay for heavier loads)
- **220Ω Resistor** (if using external LED)
- **USB Cable** (for Arduino connection)
- **Computer** with USB ports

### Software Requirements
- **Node.js** (v14 or higher)
- **npm** or **yarn**
- **Arduino IDE** (for uploading firmware)
- **Modern web browser** (Chrome, Firefox, Safari, Edge)

---

## 📝 Installation Steps

### Step 1: Install Node Dependencies

```bash
# Root dependencies
npm install

# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install

# Return to root
cd ..
```

### Step 2: Upload Arduino Firmware

1. **Open Arduino IDE**
2. **Connect Arduino** to your computer via USB
3. **Open the sketch**: `hardware/arduino_controller.ino`
4. **Select Board**: Tools → Board → [Your Arduino Model]
5. **Select Port**: Tools → Port → [Your COM Port]
6. **Upload**: Click Upload button or Ctrl+U

**Expected Behavior After Upload:**
- LED will flash 4 times (ready indicator)
- Arduino will listen on the serial port at 9600 baud

---

## 🚀 Running the Application

### Terminal 1: Start Backend Server

```bash
cd backend
npm run dev
```

**Expected Output:**
```
Connected to SQLite database
Enhanced database tables initialized
Serial Port COM7 Opened
Serial Port listening on 9600 baud
Server is running on port 5000
```

### Terminal 2: Start Frontend Development Server

```bash
cd frontend
npm run dev
```

**Expected Output:**
```
Compiled successfully!
You can now view inclusive-speech-frontend in the browser.
  Local:            http://localhost:3000
```

### Open the Application

Open your web browser and navigate to: **http://localhost:3000**

---

## 🎮 Using the Application

### 1. Button Control
- Click **Turn ON** button to send `LIGHT_ON\n` to Arduino
- Click **Turn OFF** button to send `LIGHT_OFF\n` to Arduino
- Status indicator will update in real-time

### 2. Speech Input
- Click **Start Listening** button
- Speak a command:
  - "light on"
  - "turn on the light"
  - "turn the light on"
  - "light off"
  - "turn off the light"
- System will recognize and execute the command

### 3. Text Input
- Type a command in the text box:
  - "light on"
  - "light off"
  - "turn on the light"
  - "switch off the light"
- Click **Send** or press Enter
- Command will be processed and sent to Arduino

---

## 📊 API Endpoints

### 1. Check Light Status
**GET** `/api/light/status`

Response:
```json
{
  "connected": true,
  "port": "COM7",
  "baudRate": 9600,
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

### 2. Send Direct Command
**POST** `/api/light/command`

Request:
```json
{
  "command": "LIGHT_ON",
  "source": "button"
}
```

Response:
```json
{
  "success": true,
  "command": "LIGHT_ON",
  "result": {
    "sent": "LIGHT_ON\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  }
}
```

### 3. Send Speech Command
**POST** `/api/light/speech`

Request:
```json
{
  "speechText": "light on"
}
```

Response:
```json
{
  "success": true,
  "speechInput": "light on",
  "normalizedCommand": "LIGHT_ON",
  "result": {
    "sent": "LIGHT_ON\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  }
}
```

### 4. Send Text Command
**POST** `/api/light/text`

Request:
```json
{
  "textInput": "turn off the light"
}
```

Response:
```json
{
  "success": true,
  "textInput": "turn off the light",
  "normalizedCommand": "LIGHT_OFF",
  "result": {
    "sent": "LIGHT_OFF\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  }
}
```

### 5. Get Arduino Info
**GET** `/api/light/info`

Response:
```json
{
  "current": {
    "connected": true,
    "port": "COM7",
    "baudRate": 9600
  },
  "availablePorts": [
    {
      "path": "COM7",
      "manufacturer": "Arduino LLC",
      "serialNumber": "550153537323518081B1"
    }
  ]
}
```

---

## ✅ Testing Checklist

### 1. Hardware Connection Test
- [ ] Arduino connected to PC via USB
- [ ] Arduino appears in Device Manager / System Report
- [ ] LED responds to manual Arduino commands

### 2. Serial Communication Test
```bash
# Check available COM ports (Windows PowerShell)
[System.IO.Ports.SerialPort]::GetPortNames()

# Or use Arduino IDE: Tools → Port
```

### 3. Backend Connectivity Test
```bash
# Test health endpoint
curl http://localhost:5000/api/health

# Expected response:
# {"status":"OK","message":"Inclusive Speech Command System API is running"}

# Test Arduino status
curl http://localhost:5000/api/light/status
```

### 4. Frontend UI Test
- [ ] Open http://localhost:3000
- [ ] Arduino connection status shows "Connected"
- [ ] Light status displays correctly
- [ ] All three input methods are visible

### 5. Button Control Test
- [ ] Click ON button → Arduino LED turns on
- [ ] Click OFF button → Arduino LED turns off
- [ ] Status display updates immediately
- [ ] Command history shows the action

### 6. Text Input Test
- [ ] Type "light on" → LED turns on
- [ ] Type "turn off the light" → LED turns off
- [ ] Type "invalid text" → Shows error with suggestion
- [ ] Press Enter → Same as clicking Send

### 7. Speech Input Test (if microphone available)
- [ ] Click "Start Listening"
- [ ] Say "light on" → LED turns on
- [ ] Say "turn off the light" → LED turns off
- [ ] Say random words → Shows error suggestion

### 8. Command Normalization Test
The following phrases should all work:

**For ON:**
- "light on"
- "turn on the light"
- "turn on light"
- "turn the light on"
- "switch on the light"

**For OFF:**
- "light off"
- "turn off the light"
- "turn off light"
- "turn the light off"
- "switch off the light"

---

## 🐛 Troubleshooting

### Issue: "Arduino port not connected"

**Solution:**
1. Check physical USB connection
2. Verify COM port number in Device Manager
3. Restart backend server
4. Check `backend/src/server.js` for correct port detection logic

```bash
# Log which ports are being detected
curl http://localhost:5000/api/light/info
```

### Issue: Arduino LED not turning on/off

**Solution:**
1. Check Arduino firmware is uploaded correctly
2. Verify LED is connected to PIN 13 (or configured pin)
3. Check serial monitor in Arduino IDE for incoming data:
   - Open Arduino IDE → Tools → Serial Monitor
   - Set baud rate to 9600
   - Check if commands arrive as `LIGHT_ON\n` or `LIGHT_OFF\n`

### Issue: Speech recognition not working

**Solution:**
1. Ensure microphone is enabled in browser
2. Check browser console for errors (F12)
3. Try in Chrome/Firefox (best support)
4. Grant microphone permission when prompted
5. Try saying commands more clearly

### Issue: CORS errors in browser console

**Solution:**
1. Verify backend is running on port 5000
2. Check `frontend/package.json` has `"proxy": "http://localhost:5000"`
3. Restart frontend development server

### Issue: Database errors in console

**Solution:**
1. Delete the old database: `backend/speech_command_system.db`
2. Restart backend server to recreate tables

---

## 📱 Hardware Circuit Diagram

### Using Built-in LED (PIN 13)
```
Arduino Uno
├── PIN 13 ──→ [LED Cathode] ──→ GND
└── GND ──→ Power Ground
```

### Using External LED (PIN 2)
```
Arduino Uno
├── PIN 2 ──→ [220Ω Resistor] ──→ [LED Anode (+)]
│                                    ↓
│                                 [LED Cathode (-)]
│                                    ↓
└── GND ──────────────────────→ [LED Cathode (-)]
```

**To use PIN 2 instead of PIN 13:**
1. Edit `hardware/arduino_controller.ino`
2. Change line 16: `const int LED_PIN = 2;`
3. Re-upload to Arduino

---

## 🔄 Serial Communication Flow

### Request Flow
```
1. User clicks button / types / speaks
   ↓
2. Frontend calls API endpoint
   ↓
3. Backend normalizes input (speech/text → LIGHT_ON/LIGHT_OFF)
   ↓
4. Backend sends to Arduino: "LIGHT_ON\n" or "LIGHT_OFF\n"
   ↓
5. Arduino receives and processes
   ↓
6. Arduino toggles LED
   ↓
7. Arduino sends acknowledgment: "ACK: LIGHT_ON\n"
   ↓
8. Frontend receives success response and updates UI
```

### Response Flow
```
Arduino serial output: "ACK: LIGHT_ON\n"
   ↓
Backend parser reads from serial port
   ↓
Backend logs: "Arduino says: ACK: LIGHT_ON"
   ↓
Frontend displays success message
   ↓
Status indicator updates
```

---

## 📚 File Structure

```
root/
├── backend/
│   ├── src/
│   │   ├── server.js                    # Main Express server with serial logic
│   │   ├── middleware/                  # Express middleware
│   │   ├── models/                      # Database models
│   │   ├── routes/                      # API routes
│   │   └── utils/                       # Utility functions
│   ├── package.json                     # Backend dependencies
│   └── speech_command_system.db         # SQLite database (auto-created)
│
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   └── SmartHomeLightController.js    # Main UI component
│   │   ├── pages/                       # Page components
│   │   ├── styles/                      # CSS files
│   │   ├── App.js                       # App root
│   │   ├── index.js                     # Entry point
│   │   └── index.css                    # Global styles
│   ├── public/
│   │   └── index.html                   # HTML template
│   ├── package.json                     # Frontend dependencies
│   └── tailwind.config.js               # Tailwind CSS config
│
├── hardware/
│   ├── arduino_controller.ino           # Arduino firmware
│   └── README.md                        # Hardware setup guide
│
├── package.json                         # Root dependencies
├── README.md                            # Project readme
└── SMART_HOME_LIGHT_SETUP.md           # This file
```

---

## 🌐 Accessing from Different Machines

### Local Network Access

**From another computer on the same network:**

1. Find your machine's IP address:
   ```bash
   # Windows PowerShell
   ipconfig
   # Look for IPv4 Address (e.g., 192.168.1.100)
   
   # Mac/Linux
   ifconfig
   # Look for inet address
   ```

2. Access the application:
   ```
   http://<YOUR_IP>:3000
   ```

### Production Deployment

For production, consider:
- Using a reverse proxy (nginx)
- Securing API with authentication
- Running on a fixed IP or domain
- Using environment variables for configuration
- Running both services as system services (PM2, systemd)

---

## 🔐 Security Notes

1. **Serial Port Access**: Only authorized users should have access to serial devices
2. **API Authentication**: Consider adding JWT authentication for production
3. **Command Validation**: All commands are validated before sending to Arduino
4. **Database**: Store sensitive data encrypted
5. **CORS**: Currently allows all origins - restrict in production

---

## 📈 Performance & Scalability

### Current Limitations
- Single Arduino connection (non-concurrent)
- In-memory learning profiles (lost on restart)
- SQLite for local development (not scalable to many users)

### Scaling Recommendations
1. Use connection pooling for multiple Arduinos
2. Move learning profiles to Redis
3. Migrate to PostgreSQL for production
4. Implement queue system (Bull, RabbitMQ) for command buffering
5. Add load balancing with multiple backend instances

---

## 🆘 Support & Documentation

### Quick Reference
- **Backend Health**: `curl http://localhost:5000/api/health`
- **Arduino Info**: `curl http://localhost:5000/api/light/info`
- **Frontend**: `http://localhost:3000`
- **Backend Logs**: Check terminal running `npm run dev` in backend folder

### Logs to Check
1. **Backend Console**: Serial port connection, command processing
2. **Frontend Console**: API calls, speech recognition events (F12)
3. **Arduino Serial Monitor**: Incoming commands and acknowledgments

---

## 🎓 Learning Resources

- **Arduino Serial Communication**: https://www.arduino.cc/reference/en/language/functions/communication/serial/
- **React Web Speech API**: https://developer.mozilla.org/en-US/docs/Web/API/Web_Speech_API
- **Express.js Serial Port**: https://serialport.io/
- **Tailwind CSS**: https://tailwindcss.com/docs

---

## ✨ Future Enhancements

- [ ] Multiple device support (lights, fans, doors)
- [ ] Voice feedback (text-to-speech)
- [ ] Machine learning for command recognition
- [ ] Guardian dashboard with analytics
- [ ] Mobile app (React Native)
- [ ] Cloud integration with AWS/Azure
- [ ] Advanced scheduling and automation
- [ ] Gesture recognition support

---

## 📝 License

MIT License - See LICENSE file for details

---

**Last Updated**: January 30, 2026  
**Tested With**: Arduino Uno, Node.js v16+, React 18, Chrome/Firefox

