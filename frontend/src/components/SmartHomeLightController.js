import React, { useState, useRef, useEffect } from 'react';
import { Lightbulb, Mic, Send, Power } from 'lucide-react';
import axios from 'axios';

const SmartHomeLightController = () => {
  // State management
  const [lightStatus, setLightStatus] = useState(null); // 'on', 'off', or null
  const [isListening, setIsListening] = useState(false);
  const [textInput, setTextInput] = useState('');
  const [feedback, setFeedback] = useState({ message: '', type: '' }); // { message, type: 'success'|'error'|'info' }
  const [isLoading, setIsLoading] = useState(false);
  const [arduinoConnected, setArduinoConnected] = useState(false);
  const [commandHistory, setCommandHistory] = useState([]);

  // References
  const recognitionRef = useRef(null);
  const speechFeedbackRef = useRef('');

  // Initialize speech recognition
  useEffect(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (SpeechRecognition) {
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;
      recognitionRef.current.lang = 'en-US';

      recognitionRef.current.onstart = () => {
        setIsListening(true);
        setFeedback({ message: 'Listening...', type: 'info' });
      };

      recognitionRef.current.onresult = (event) => {
        let transcript = '';
        for (let i = event.resultIndex; i < event.results.length; i++) {
          transcript += event.results[i][0].transcript;
        }
        speechFeedbackRef.current = transcript;
        setFeedback({ message: `Heard: "${transcript}"`, type: 'info' });
        handleSpeechCommand(transcript);
      };

      recognitionRef.current.onerror = (event) => {
        console.error('Speech recognition error:', event.error);
        setFeedback({ message: `Speech error: ${event.error}`, type: 'error' });
        setIsListening(false);
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    // Check Arduino connection status
    checkArduinoStatus();
    const interval = setInterval(checkArduinoStatus, 5000); // Check every 5 seconds

    return () => clearInterval(interval);
  }, []);

  // Check Arduino connection
  const checkArduinoStatus = async () => {
    try {
      const response = await axios.get('/api/light/status');
      setArduinoConnected(response.data.connected);
    } catch (error) {
      console.error('Error checking Arduino status:', error);
      setArduinoConnected(false);
    }
  };

  // Handle speech command
  const handleSpeechCommand = async (speechText) => {
    setIsLoading(true);
    try {
      const response = await axios.post('/api/light/speech', {
        speechText: speechText
      });

      if (response.data.success) {
        const command = response.data.normalizedCommand;
        const newStatus = command === 'LIGHT_ON' ? 'on' : 'off';
        setLightStatus(newStatus);
        addCommandToHistory(speechText, command, 'speech', 'success');
        setFeedback({
          message: `✓ Light turned ${newStatus.toUpperCase()}`,
          type: 'success'
        });
      }
    } catch (error) {
      console.error('Speech command error:', error);
      addCommandToHistory(speechText, 'UNKNOWN', 'speech', 'error');
      setFeedback({
        message: error.response?.data?.suggestion || 'Speech command failed. Try "light on" or "light off"',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle text command
  const handleTextCommand = async () => {
    if (!textInput.trim()) {
      setFeedback({ message: 'Please enter a command', type: 'error' });
      return;
    }

    setIsLoading(true);
    try {
      const response = await axios.post('/api/light/text', {
        textInput: textInput
      });

      if (response.data.success) {
        const command = response.data.normalizedCommand;
        const newStatus = command === 'LIGHT_ON' ? 'on' : 'off';
        setLightStatus(newStatus);
        addCommandToHistory(textInput, command, 'text', 'success');
        setFeedback({
          message: `✓ Light turned ${newStatus.toUpperCase()}`,
          type: 'success'
        });
        setTextInput(''); // Clear input
      }
    } catch (error) {
      console.error('Text command error:', error);
      addCommandToHistory(textInput, 'UNKNOWN', 'text', 'error');
      setFeedback({
        message: error.response?.data?.suggestion || 'Text command failed. Try "light on" or "light off"',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle button click (ON)
  const handleLightOn = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post('/api/light/command', {
        command: 'LIGHT_ON',
        source: 'button'
      });

      if (response.data.success) {
        setLightStatus('on');
        addCommandToHistory('ON button clicked', 'LIGHT_ON', 'button', 'success');
        setFeedback({
          message: '✓ Light turned ON',
          type: 'success'
        });
      }
    } catch (error) {
      console.error('Button ON error:', error);
      addCommandToHistory('ON button clicked', 'LIGHT_ON', 'button', 'error');
      setFeedback({
        message: 'Failed to turn light ON',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle button click (OFF)
  const handleLightOff = async () => {
    setIsLoading(true);
    try {
      const response = await axios.post('/api/light/command', {
        command: 'LIGHT_OFF',
        source: 'button'
      });

      if (response.data.success) {
        setLightStatus('off');
        addCommandToHistory('OFF button clicked', 'LIGHT_OFF', 'button', 'success');
        setFeedback({
          message: '✓ Light turned OFF',
          type: 'success'
        });
      }
    } catch (error) {
      console.error('Button OFF error:', error);
      addCommandToHistory('OFF button clicked', 'LIGHT_OFF', 'button', 'error');
      setFeedback({
        message: 'Failed to turn light OFF',
        type: 'error'
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle speech button
  const handleMicClick = () => {
    if (!recognitionRef.current) {
      setFeedback({
        message: 'Speech recognition not supported in this browser',
        type: 'error'
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
    } else {
      recognitionRef.current.start();
    }
  };

  // Add command to history
  const addCommandToHistory = (input, command, method, status) => {
    const newEntry = {
      id: Date.now(),
      input,
      command,
      method, // 'speech', 'text', 'button'
      status, // 'success', 'error'
      timestamp: new Date().toLocaleTimeString()
    };
    setCommandHistory(prev => [newEntry, ...prev].slice(0, 10)); // Keep last 10 commands
  };

  // Auto-clear feedback after 3 seconds
  useEffect(() => {
    if (feedback.message) {
      const timer = setTimeout(() => {
        setFeedback({ message: '', type: '' });
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [feedback]);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Lightbulb size={40} className="text-yellow-500" />
            <h1 className="text-4xl font-bold text-gray-800">Smart Light Controller</h1>
          </div>
          <p className="text-gray-600">Control your light with voice, text, or buttons</p>
        </div>

        {/* Arduino Connection Status */}
        <div className="mb-6 p-4 bg-white rounded-lg shadow-md border-l-4 border-blue-500">
          <div className="flex items-center gap-2">
            <div className={`w-3 h-3 rounded-full ${arduinoConnected ? 'bg-green-500' : 'bg-red-500'}`} />
            <span className="text-sm font-medium text-gray-700">
              Arduino: {arduinoConnected ? 'Connected' : 'Disconnected'}
            </span>
          </div>
        </div>

        {/* Main Container */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          {/* Light Status Display */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-xl shadow-lg p-8 text-center h-full flex flex-col justify-center">
              <h2 className="text-xl font-semibold text-gray-700 mb-6">Light Status</h2>
              <div className="flex justify-center mb-6">
                <div
                  className={`w-32 h-32 rounded-full flex items-center justify-center transition-all duration-300 ${
                    lightStatus === 'on'
                      ? 'bg-yellow-300 shadow-lg'
                      : 'bg-gray-300 shadow-sm'
                  }`}
                >
                  <Lightbulb
                    size={64}
                    className={`transition-colors ${
                      lightStatus === 'on' ? 'text-yellow-600' : 'text-gray-600'
                    }`}
                  />
                </div>
              </div>
              <div className="text-4xl font-bold text-gray-800 mb-4">
                {lightStatus ? lightStatus.toUpperCase() : '—'}
              </div>
              <p className="text-sm text-gray-500">
                {lightStatus === null && 'Status unknown'}
                {lightStatus === 'on' && 'Light is currently ON'}
                {lightStatus === 'off' && 'Light is currently OFF'}
              </p>
            </div>
          </div>

          {/* Control Panels */}
          <div className="lg:col-span-2 space-y-6">
            {/* Feedback Message */}
            {feedback.message && (
              <div
                className={`p-4 rounded-lg font-medium transition-all ${
                  feedback.type === 'success'
                    ? 'bg-green-100 text-green-800 border-l-4 border-green-500'
                    : feedback.type === 'error'
                    ? 'bg-red-100 text-red-800 border-l-4 border-red-500'
                    : 'bg-blue-100 text-blue-800 border-l-4 border-blue-500'
                }`}
              >
                {feedback.message}
              </div>
            )}

            {/* Button Controls */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Button Control</h3>
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={handleLightOn}
                  disabled={isLoading}
                  className="bg-green-500 hover:bg-green-600 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-lg"
                >
                  <Power size={24} />
                  Turn ON
                </button>
                <button
                  onClick={handleLightOff}
                  disabled={isLoading}
                  className="bg-red-500 hover:bg-red-600 disabled:bg-gray-400 text-white font-bold py-4 px-6 rounded-lg transition-colors flex items-center justify-center gap-2 text-lg"
                >
                  <Power size={24} />
                  Turn OFF
                </button>
              </div>
            </div>

            {/* Speech Input */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Speech Input</h3>
              <p className="text-sm text-gray-600 mb-4">
                Try saying: "light on", "light off", "turn on the light", etc.
              </p>
              <button
                onClick={handleMicClick}
                disabled={isLoading}
                className={`w-full py-4 px-6 rounded-lg font-bold transition-colors flex items-center justify-center gap-2 text-lg ${
                  isListening
                    ? 'bg-red-500 hover:bg-red-600 text-white'
                    : 'bg-blue-500 hover:bg-blue-600 disabled:bg-gray-400 text-white'
                }`}
              >
                <Mic size={24} />
                {isListening ? 'Stop Listening' : 'Start Listening'}
              </button>
            </div>

            {/* Text Input */}
            <div className="bg-white rounded-xl shadow-lg p-6">
              <h3 className="text-lg font-semibold text-gray-700 mb-4">Text Input</h3>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleTextCommand()}
                  placeholder="Type: 'light on' or 'light off'"
                  disabled={isLoading}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 rounded-lg focus:outline-none focus:border-blue-500"
                />
                <button
                  onClick={handleTextCommand}
                  disabled={isLoading || !textInput.trim()}
                  className="bg-indigo-500 hover:bg-indigo-600 disabled:bg-gray-400 text-white font-bold py-3 px-6 rounded-lg transition-colors flex items-center gap-2"
                >
                  <Send size={20} />
                  Send
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Command History */}
        {commandHistory.length > 0 && (
          <div className="bg-white rounded-xl shadow-lg p-6">
            <h3 className="text-lg font-semibold text-gray-700 mb-4">Recent Commands</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {commandHistory.map((entry) => (
                <div
                  key={entry.id}
                  className={`p-3 rounded-lg text-sm flex justify-between items-center border-l-4 ${
                    entry.status === 'success'
                      ? 'bg-green-50 border-green-500'
                      : 'bg-red-50 border-red-500'
                  }`}
                >
                  <div className="flex-1">
                    <div className="font-medium text-gray-800">
                      [{entry.method.toUpperCase()}] {entry.input}
                    </div>
                    <div className="text-xs text-gray-600">
                      {entry.timestamp} → {entry.command}
                    </div>
                  </div>
                  <div
                    className={`px-2 py-1 rounded text-xs font-bold ${
                      entry.status === 'success'
                        ? 'bg-green-200 text-green-800'
                        : 'bg-red-200 text-red-800'
                    }`}
                  >
                    {entry.status.toUpperCase()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default SmartHomeLightController;
