# Hardware Setup Guide

## 1. Creating the Circuit
You need:
- 1x Arduino Board (Uno, Nano, Mega, etc.)
- 1x LED (Any color)
- 1x Resistor (220 ohm - Red, Red, Brown)
- Jumper wires

**Wiring:**
1. Connect the **Long Leg (+)** of the LED to **Digital Pin 13** (or Pin 2 if you changed the code).
2. Connect the **Short Leg (-)** of the LED to one end of the Resistor.
3. Connect the other end of the Resistor to **GND** on the Arduino.

*Note: Pin 13 also has a built-in LED on most Arduinos, so you can test without an external LED first.*

## 2. Uploading Code
1. Open `arduino_controller.ino` in the Arduino IDE.
2. Connect your Arduino via USB.
3. Select your Board and Port from the Tools menu.
4. Click **Upload**.

## 3. Testing
1. Open the **Serial Monitor** (Tools > Serial Monitor).
2. Set baud rate to **9600**.
3. Set line ending to **Newline** or **Both NL & CR**.
4. Type `LIGHT_ON` and press Enter -> LED should turn ON.
5. Type `LIGHT_OFF` and press Enter -> LED should turn OFF.
