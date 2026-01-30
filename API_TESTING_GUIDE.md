# API Testing Guide - Smart Home Light Controller

## Quick API Tests Using cURL

### Prerequisites
- Backend server running on `http://localhost:5000`
- cURL installed (or PowerShell for Windows)

---

## Test 1: Health Check

```bash
curl http://localhost:5000/api/health
```

**Expected Response:**
```json
{
  "status": "OK",
  "message": "Inclusive Speech Command System API is running"
}
```

**What it tests:** Backend server is running and responding

---

## Test 2: Check Arduino Connection Status

```bash
curl http://localhost:5000/api/light/status
```

**Expected Response:**
```json
{
  "connected": true,
  "port": "COM7",
  "baudRate": 9600,
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

**What it tests:**
- Arduino serial port connection
- Port name (COM7, /dev/ttyUSB0, etc.)
- Baud rate (should be 9600)

---

## Test 3: Get Arduino Port Information

```bash
curl http://localhost:5000/api/light/info
```

**Expected Response:**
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
    },
    {
      "path": "COM3",
      "manufacturer": "Silicon Labs",
      "serialNumber": "N/A"
    }
  ],
  "timestamp": "2026-01-30T10:30:00.000Z"
}
```

**What it tests:** Discovery of available COM ports and current connection

---

## Test 4: Send Direct Command - LIGHT ON

```bash
curl -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_ON","source":"button"}'
```

**Expected Response:**
```json
{
  "success": true,
  "command": "LIGHT_ON",
  "source": "button",
  "result": {
    "sent": "LIGHT_ON\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Light command LIGHT_ON sent successfully"
}
```

**What it tests:** Direct serial command execution to Arduino

---

## Test 5: Send Direct Command - LIGHT OFF

```bash
curl -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_OFF","source":"button"}'
```

**Expected Response:**
```json
{
  "success": true,
  "command": "LIGHT_OFF",
  "source": "button",
  "result": {
    "sent": "LIGHT_OFF\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Light command LIGHT_OFF sent successfully"
}
```

---

## Test 6: Speech Command Recognition - "light on"

```bash
curl -X POST http://localhost:5000/api/light/speech \
  -H "Content-Type: application/json" \
  -d '{"speechText":"light on"}'
```

**Expected Response:**
```json
{
  "success": true,
  "speechInput": "light on",
  "normalizedCommand": "LIGHT_ON",
  "result": {
    "sent": "LIGHT_ON\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Speech command processed: LIGHT_ON"
}
```

**What it tests:** Speech command normalization

---

## Test 7: Speech Command Recognition - "turn off the light"

```bash
curl -X POST http://localhost:5000/api/light/speech \
  -H "Content-Type: application/json" \
  -d '{"speechText":"turn off the light"}'
```

**Expected Response:**
```json
{
  "success": true,
  "speechInput": "turn off the light",
  "normalizedCommand": "LIGHT_OFF",
  "result": {
    "sent": "LIGHT_OFF\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Speech command processed: LIGHT_OFF"
}
```

---

## Test 8: Text Command Recognition - "light on"

```bash
curl -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"light on"}'
```

**Expected Response:**
```json
{
  "success": true,
  "textInput": "light on",
  "normalizedCommand": "LIGHT_ON",
  "result": {
    "sent": "LIGHT_ON\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Text command processed: LIGHT_ON"
}
```

---

## Test 9: Text Command Recognition - "switch off the light"

```bash
curl -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"switch off the light"}'
```

**Expected Response:**
```json
{
  "success": true,
  "textInput": "switch off the light",
  "normalizedCommand": "LIGHT_OFF",
  "result": {
    "sent": "LIGHT_OFF\n",
    "timestamp": "2026-01-30T10:30:00.000Z"
  },
  "message": "Text command processed: LIGHT_OFF"
}
```

---

## Test 10: Error Case - Invalid Command Text

```bash
curl -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"play music"}'
```

**Expected Response:**
```json
{
  "success": false,
  "error": "Text not recognized",
  "input": "play music",
  "suggestion": "Try typing \"light on\" or \"light off\""
}
```

**What it tests:** Error handling for unrecognized commands

---

## Test 11: Stress Test - Rapid Commands

Send multiple commands in quick succession:

```bash
for i in {1..5}; do
  curl -X POST http://localhost:5000/api/light/command \
    -H "Content-Type: application/json" \
    -d '{"command":"LIGHT_ON","source":"stress_test"}'
  sleep 0.5
done
```

**Expected:** All commands should succeed without errors

---

## Windows PowerShell Examples

### Test 1: Health Check (PowerShell)

```powershell
$uri = "http://localhost:5000/api/health"
$response = Invoke-RestMethod -Uri $uri -Method Get
$response | ConvertTo-Json
```

### Test 2: Send LIGHT ON Command (PowerShell)

```powershell
$uri = "http://localhost:5000/api/light/command"
$body = @{
    command = "LIGHT_ON"
    source = "button"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri $uri -Method Post `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body

$response | ConvertTo-Json
```

### Test 3: Send Speech Command (PowerShell)

```powershell
$uri = "http://localhost:5000/api/light/speech"
$body = @{
    speechText = "light on"
} | ConvertTo-Json

$response = Invoke-RestMethod -Uri $uri -Method Post `
    -Headers @{"Content-Type"="application/json"} `
    -Body $body

$response | ConvertTo-Json
```

### Test 4: Get Arduino Status (PowerShell)

```powershell
$uri = "http://localhost:5000/api/light/status"
$response = Invoke-RestMethod -Uri $uri -Method Get
$response | ConvertTo-Json
```

---

## Valid Speech/Text Phrases

The system recognizes these phrases and maps them correctly:

### Maps to LIGHT_ON:
- "light on"
- "turn on the light"
- "turn on light"
- "turn the light on"
- "switch on the light"
- "switch on light"
- "on"
- "light_on"

### Maps to LIGHT_OFF:
- "light off"
- "turn off the light"
- "turn off light"
- "turn the light off"
- "switch off the light"
- "switch off light"
- "off"
- "light_off"

---

## Expected Arduino Responses

When commands are sent to Arduino, it responds with acknowledgments:

### Arduino Response for LIGHT_ON:
```
ACK: LIGHT_ON
```

### Arduino Response for LIGHT_OFF:
```
ACK: LIGHT_OFF
```

These appear in the backend console output like:
```
Arduino says: ACK: LIGHT_ON
```

---

## Serial Communication Verification

### Check Arduino Serial Monitor

1. Open Arduino IDE
2. Go to Tools → Serial Monitor
3. Set baud rate to **9600**
4. Send test command from API
5. You should see `LIGHT_ON` or `LIGHT_OFF` in the monitor
6. Arduino will echo back `ACK: LIGHT_ON` or `ACK: LIGHT_OFF`

---

## Troubleshooting API Issues

### Issue: Connection Refused

**Problem:** `curl: (7) Failed to connect to localhost port 5000`

**Solution:**
- Ensure backend is running: `npm run dev` in backend folder
- Check if port 5000 is available: `netstat -an | findstr :5000` (Windows)

### Issue: Arduino Port Not Connected

**Problem:** Status shows `"connected": false`

**Solution:**
- Check USB connection to Arduino
- Verify Arduino firmware is uploaded
- Restart backend server
- Check Device Manager for COM port

### Issue: Command Not Recognized

**Problem:** Returns `"success": false, "error": "Text not recognized"`

**Solution:**
- Check spelling of phrase
- Ensure phrase is in the valid list above
- Try one of the standard phrases

### Issue: Timeout Error

**Problem:** Request hangs and eventually times out

**Solution:**
- Check if Arduino is actually connected
- Verify serial port is not in use by another program
- Check backend logs for error messages

---

## Performance Metrics

### Expected Response Times

- **Health Check**: < 10ms
- **Status Check**: < 50ms
- **Command Execution**: 50-200ms (including serial write)
- **Speech Recognition**: 100-300ms (varies by hardware)

### System Limits

- **Maximum Commands**: No hard limit (tested up to 100/sec)
- **Concurrent Connections**: Depends on Node.js (typically 1000+)
- **Serial Port Buffer**: 32 bytes (Arduino side)

---

## Testing Checklist

- [ ] Health endpoint responds
- [ ] Arduino status shows connected
- [ ] LIGHT_ON command works
- [ ] LIGHT_OFF command works
- [ ] Speech phrases recognized correctly
- [ ] Text phrases recognized correctly
- [ ] Error handling works for invalid input
- [ ] Arduino LED changes state immediately
- [ ] No errors in backend console
- [ ] Response times are reasonable

---

## Advanced Testing with curl Scripts

### Test All Features (Bash Script)

```bash
#!/bin/bash

echo "Testing Smart Home Light Controller API"
echo "========================================"

# Health
echo -e "\n[1] Health Check:"
curl -s http://localhost:5000/api/health | jq .

# Status
echo -e "\n[2] Arduino Status:"
curl -s http://localhost:5000/api/light/status | jq .

# Commands
echo -e "\n[3] LIGHT ON Command:"
curl -s -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_ON"}' | jq .

echo -e "\n[4] LIGHT OFF Command:"
curl -s -X POST http://localhost:5000/api/light/command \
  -H "Content-Type: application/json" \
  -d '{"command":"LIGHT_OFF"}' | jq .

# Speech
echo -e "\n[5] Speech: 'light on':"
curl -s -X POST http://localhost:5000/api/light/speech \
  -H "Content-Type: application/json" \
  -d '{"speechText":"light on"}' | jq .

echo -e "\n[6] Speech: 'turn off the light':"
curl -s -X POST http://localhost:5000/api/light/speech \
  -H "Content-Type: application/json" \
  -d '{"speechText":"turn off the light"}' | jq .

# Text
echo -e "\n[7] Text: 'light on':"
curl -s -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"light on"}' | jq .

echo -e "\n[8] Text: 'switch off the light':"
curl -s -X POST http://localhost:5000/api/light/text \
  -H "Content-Type: application/json" \
  -d '{"textInput":"switch off the light"}' | jq .

echo -e "\n========================================"
echo "Testing Complete"
```

---

## Logging and Debugging

### Backend Console Output

Look for these messages:

```
[Arduino] Sending: LIGHT_ON
Arduino says: ACK: LIGHT_ON
[Arduino] Sending: LIGHT_OFF
Arduino says: ACK: LIGHT_OFF
```

### Check Request Headers

```bash
curl -v http://localhost:5000/api/light/status
```

The `-v` flag shows all request/response headers

### Pretty-print JSON Responses

Install `jq` for cleaner output:
```bash
curl -s http://localhost:5000/api/health | jq .
```

---

**Last Updated:** January 30, 2026  
**Tested With:** curl 7.81+, PowerShell 5.1+, Arduino IDE 1.8.19+
