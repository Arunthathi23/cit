/*
 * Arduino LED Controller for Smart Home Dashboard
 * 
 * Commands:
 * - "LIGHT_ON": Turns LED on
 * - "LIGHT_OFF": Turns LED off
 * 
 * Circuit:
 * - LED connected to Pin 13 (Built-in LED) or external Pin 2
 * - If using external LED: Long leg (+) to Pin 2, Short leg (-) to GND via 220ohm resistor
 */

const int BUFFER_SIZE = 32;
char inputBuffer[BUFFER_SIZE];
int bufferIndex = 0;

// Setup pins
const int LED_PIN = 13; // Built-in LED. Change to 2 if using external LED.

void setup() {
  // Initialize LED pin
  pinMode(LED_PIN, OUTPUT);
  
  // Initialize Serial communication
  Serial.begin(9600); // Baud rate must match the sender
  
  // Flash LED to indicate ready
  digitalWrite(LED_PIN, HIGH);
  delay(200);
  digitalWrite(LED_PIN, LOW);
  delay(200);
  digitalWrite(LED_PIN, HIGH);
  delay(200);
  digitalWrite(LED_PIN, LOW);
}

void loop() {
  // Check if data is available to read
  if (Serial.available() > 0) {
    char incomingChar = Serial.read();
    
    // Check for newline (end of command)
    if (incomingChar == '\n' || incomingChar == '\r') {
      if (bufferIndex > 0) {
        // Null-terminate the string
        inputBuffer[bufferIndex] = '\0';
        processCommand(inputBuffer);
        // Reset buffer
        bufferIndex = 0;
      }
    } else {
      // Add character to buffer if safe
      if (bufferIndex < BUFFER_SIZE - 1) {
        inputBuffer[bufferIndex++] = incomingChar;
      }
    }
  }
}

void processCommand(char* command) {
  // Use strcmp for string comparison
  if (strcmp(command, "LIGHT_ON") == 0) {
    digitalWrite(LED_PIN, HIGH);
    Serial.println("ACK: LIGHT_ON");
  } 
  else if (strcmp(command, "LIGHT_OFF") == 0) {
    digitalWrite(LED_PIN, LOW);
    Serial.println("ACK: LIGHT_OFF");
  }
}
