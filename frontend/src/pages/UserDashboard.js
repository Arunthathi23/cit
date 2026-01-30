import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lightbulb, Fan, DoorOpen, Bell, Mic, MicOff, Volume2, VolumeX, LogOut, Settings, Users } from 'lucide-react';

const UserDashboard = ({ presetMode = null }) => {
  const navigate = useNavigate();
  const [isListening, setIsListening] = useState(false);
  const [manualListenMode, setManualListenMode] = useState(false); // New state for push-to-talk
  const [devices, setDevices] = useState({
    light: { on: false, icon: Lightbulb, label: 'Light' },
    fan: { on: false, icon: Fan, label: 'Fan' },
    door: { on: false, icon: DoorOpen, label: 'Door' },
    bell: { on: false, icon: Bell, label: 'Bell' }
  });
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [hoveredDevice, setHoveredDevice] = useState(null);
  const [confidenceMode, setConfidenceMode] = useState(false);
  const [failedAttempts, setFailedAttempts] = useState(0);
  const [lastCommandTime, setLastCommandTime] = useState(Date.now());
  const [showGuide, setShowGuide] = useState(false);
  const [userPreferences, setUserPreferences] = useState({
    interactionNeeds: {},
    supportPreferences: {},
    adaptations: {}
  });
  const [screenGlow, setScreenGlow] = useState('');
  const [typingInput, setTypingInput] = useState('');
  const [liveTranscript, setLiveTranscript] = useState(''); // Real-time speech text
  const [personalizedSuggestions, setPersonalizedSuggestions] = useState([]);
  const [learningAnalytics, setLearningAnalytics] = useState(null);
  const [suggestedCommands, setSuggestedCommands] = useState([
    'Light ON',
    'Light OFF',
    'Fan ON',
    'Fan OFF',
    'Door Open',
    'Door Close',
    'Bell Ring'
  ]);
  const [triggerWords, setTriggerWords] = useState({
    primary: 'Hello Assist',
    secondary: ['Help', 'Emergency', 'Guide']
  });
  const [showTriggerSettings, setShowTriggerSettings] = useState(false);
  const [newTriggerWord, setNewTriggerWord] = useState('');
  const recognitionRef = useRef(null);
  const synthRef = useRef(window.speechSynthesis);

  // Simplified Interface Logic
  const shouldSimplifyInterface = () => {
    // PRESET OVERRIDE
    if (presetMode === 'cognitive') return true;

    const hasCognitiveSupport = userPreferences.interactionNeeds?.needsSimpleInterface;
    const confidenceModeActive = failedAttempts >= 2 || (Date.now() - lastCommandTime > 30000);
    return hasCognitiveSupport || confidenceModeActive;
  };

  const speak = useCallback((text) => {
    // PRESET OVERRIDE: Deaf mode always silent
    if (presetMode === 'deaf') return;

    // STRICT: Disable all audio when hearing support is enabled
    const isHearingImpaired = userPreferences.adaptations?.silentMode ||
      userPreferences.adaptations?.noAudio ||
      userPreferences.interactionNeeds?.cannotHearClearly;

    if (isHearingImpaired) {
      // Ensure absolute silence
      return;
    }

    if (!voiceEnabled) return;

    if ('speechSynthesis' in window) {
      // Cancel any ongoing speech
      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 0.9;
      utterance.pitch = 1;
      utterance.volume = 0.8;
      utterance.lang = 'en-US';

      window.speechSynthesis.speak(utterance);
    }
  }, [voiceEnabled, userPreferences.adaptations?.silentMode, userPreferences.interactionNeeds?.cannotHearClearly, presetMode]);

  // Haptic feedback for accessibility
  const vibrate = useCallback((pattern) => {
    if ('vibrate' in navigator) {
      const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;

      if (isHearingImpaired) {
        // Hearing-impaired vibration patterns
        if (pattern === 'success') {
          // Short pulse → success
          navigator.vibrate(100);
        } else if (pattern === 'error') {
          // Double pulse → error
          navigator.vibrate([100, 50, 100]);
        } else if (pattern === 'emergency') {
          // Continuous → emergency
          navigator.vibrate([200, 100, 200, 100, 200]);
        } else if (Array.isArray(pattern)) {
          // Custom pattern
          navigator.vibrate(pattern);
        }
      } else {
        // Original vibration patterns for other users
        if (pattern === 'success') {
          // Short vibration for success
          navigator.vibrate(100);
        } else if (pattern === 'error') {
          // Long vibration for error
          navigator.vibrate([200, 100, 200]);
        } else if (pattern === 'emergency') {
          // Emergency pattern
          navigator.vibrate([300, 100, 300, 100, 300]);
        } else if (Array.isArray(pattern)) {
          // Custom pattern
          navigator.vibrate(pattern);
        }
      }
    }
  }, [userPreferences.adaptations?.silentMode, userPreferences.interactionNeeds?.cannotHearClearly]);

  // Apply adaptations based on user preferences
  const applyAdaptations = (adaptations) => {
    const root = document.documentElement;

    // Cannot see clearly adaptations
    if (adaptations.voiceFirst) {
      // Enable voice-first navigation
      setVoiceEnabled(true);

      // High contrast mode
      root.style.setProperty('--bg-primary', '#000000');
      root.style.setProperty('--bg-secondary', '#1a1a1a');
      root.style.setProperty('--bg-tertiary', '#2a2a2a');
      root.style.setProperty('--text-primary', '#ffffff');
      root.style.setProperty('--text-secondary', '#cccccc');
      root.style.setProperty('--text-tertiary', '#999999');
      root.style.setProperty('--border-color', '#ffffff');
      root.style.setProperty('--accent-color', '#ffff00');
      root.style.setProperty('--success-color', '#00ff00');
      root.style.setProperty('--error-color', '#ff0000');

      // Very large text and icons
      root.style.setProperty('--font-size-base', '24px');
      root.style.setProperty('--font-size-lg', '32px');
      root.style.setProperty('--font-size-xl', '48px');
      root.style.setProperty('--font-size-2xl', '64px');
      root.style.setProperty('--icon-size-base', '32px');
      root.style.setProperty('--icon-size-lg', '48px');
      root.style.setProperty('--icon-size-xl', '64px');

      // Spoken feedback for all actions
      adaptations.spokenFeedback = true;

      // Visual elements are secondary
      root.style.setProperty('--visual-opacity', '0.3');
      root.style.setProperty('--focus-outline', '3px solid #ffff00');
    }

    // 🔇 Cannot hear clearly adaptations
    if (adaptations.silentMode || adaptations.noAudio) {
      // Completely disable all sounds
      window.speechSynthesis.cancel();
      setVoiceEnabled(false);
      adaptations.noAudio = true;

      // Enable silent feedback only
      root.style.setProperty('--feedback-mode', 'silent');

      // Large on-screen text messages
      root.style.setProperty('--feedback-text-size', '32px');
      root.style.setProperty('--feedback-padding', '20px');
      root.style.setProperty('--feedback-border', '4px solid');

      // LED/light indicators (simulated with CSS)
      root.style.setProperty('--success-indicator', '#00ff00');
      root.style.setProperty('--error-indicator', '#ff0000');
      root.style.setProperty('--indicator-size', '24px');

      // Vibration patterns (browser API)
      adaptations.hapticFeedback = true;
    }

    // 🗣️ Difficulty speaking adaptations
    if (adaptations.noVoiceInput) {
      // Disable microphone prompts and voice-input dependency
      adaptations.hideMicIcons = true;

      // Hide mic icons
      root.style.setProperty('--mic-display', 'none');

      // Enable alternative inputs
      root.style.setProperty('--input-mode', 'touch');

      // Touch buttons and gesture-based controls
      root.style.setProperty('--button-size', '80px');
      root.style.setProperty('--touch-target-size', '80px');

      // Single-tap/long-press interactions
      adaptations.gestureControls = true;
    }

    // 🧩 Needs very simple interface adaptations
    if (adaptations.minimalUI) {
      // Switch to minimal UI mode
      root.style.setProperty('--ui-complexity', 'minimal');

      // Only essential actions visible
      root.style.setProperty('--non-essential-display', 'none');

      // One task per screen
      root.style.setProperty('--layout-mode', 'single-task');

      // No nested menus
      root.style.setProperty('--menu-depth', '1');

      // Very large icons and buttons
      root.style.setProperty('--button-size', '100px');
      root.style.setProperty('--icon-size', '64px');
      root.style.setProperty('--font-size-base', '28px');

      // Clear spacing between elements
      root.style.setProperty('--spacing-large', '32px');
      root.style.setProperty('--spacing-xl', '48px');

      // No technical text or instructions
      root.style.setProperty('--technical-display', 'none');
      root.style.setProperty('--language-simple', 'true');

      // Visual clutter completely removed
      root.style.setProperty('--clutter-opacity', '0');
      root.style.setProperty('--decorations-display', 'none');
    }

    // ✋ Comfortable with touch adaptations
    if (adaptations.touchPriority) {
      // Prioritize touch interactions over voice
      root.style.setProperty('--primary-input', 'touch');

      // Increase touch target sizes
      root.style.setProperty('--touch-target-size', '80px');
      root.style.setProperty('--button-size', '80px');

      // Enable swipe-based navigation
      adaptations.swipeNavigation = true;
      root.style.setProperty('--swipe-enabled', 'true');

      // Reduce confirmation steps
      adaptations.reducedConfirmations = true;
      root.style.setProperty('--confirm-steps', '1');
    }

    // 🔊 Voice Guidance adaptations
    if (adaptations.voiceGuidance && !adaptations.noAudio) {
      adaptations.spokenPrompts = true;
      adaptations.gentleLanguage = true;
    }

    // 👁️ Visual Confirmations adaptations
    if (adaptations.visualConfirmations) {
      root.style.setProperty('--confirmation-size', 'large');
      root.style.setProperty('--confirmation-icons', 'true');
      root.style.setProperty('--confirmation-colors', 'true');
    }

    // 🧼 Simplified Interface adaptations
    if (adaptations.simplifiedInterface) {
      root.style.setProperty('--layout-simple', 'true');
      root.style.setProperty('--navigation-minimal', 'true');
      root.style.setProperty('--options-reduced', 'true');
      root.style.setProperty('--design-calm', 'true');
    }

    // 🧠 Personalized Learning adaptations
    if (adaptations.personalizedLearning) {
      adaptations.adaptiveOrdering = true;
      adaptations.guidanceReduction = true;
      adaptations.silentLearning = true;
    }
  };

  // Fetch real-time device states on load (Safe Default State)
  useEffect(() => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.id) {
      fetch(`/api/users/${user.id}/devices`)
        .then(res => res.json())
        .then(data => {
          if (Array.isArray(data)) {
            setDevices(prev => {
              const updated = { ...prev };
              data.forEach(d => {
                const type = d.device_type;
                if (updated[type]) {
                  updated[type].on = d.current_state === 'on';
                }
              });
              return updated;
            });
          }
        })
        .catch(err => console.error('Error fetching devices:', err));
    }
  }, []);

  // PRESET MODE CONFIGURATION
  useEffect(() => {
    if (presetMode) {
      console.log(`Configuring dashboard for preset mode: ${presetMode}`);

      let newPrefs = {
        interactionNeeds: {},
        supportPreferences: {},
        adaptations: {}
      };

      switch (presetMode) {
        case 'blind': // Cannot see clearly
          newPrefs = {
            interactionNeeds: { cannotSeeClearly: true },
            adaptations: { voiceFirst: true, spokenFeedback: true },
            supportPreferences: { voiceGuidance: true }
          };
          setVoiceEnabled(true);
          break;

        case 'deaf': // Cannot hear clearly
          newPrefs = {
            interactionNeeds: { cannotHearClearly: true },
            adaptations: { silentMode: true, hapticFeedback: true, noAudio: true },
            supportPreferences: { visualConfirmations: true }
          };
          setVoiceEnabled(false);
          break;

        case 'cognitive': // Cognitive support
          newPrefs = {
            interactionNeeds: { needsSimpleInterface: true },
            adaptations: { minimalUI: true },
            supportPreferences: { simplifiedInterface: true }
          };
          // Keep voice enabled but optional
          break;

        case 'mute': // Cannot speak clearly
          newPrefs = {
            interactionNeeds: { difficultySpeaking: true },
            adaptations: { noVoiceInput: true, touchPriority: true },
            supportPreferences: {}
          };
          // Voice output still okay, just no input
          break;

        default:
          break;
      }

      setUserPreferences(newPrefs);
      applyAdaptations(newPrefs.adaptations);

    } else {
      // NORMAL MODE: Load from local storage
      const preferences = JSON.parse(localStorage.getItem('userPreferences') || '{}');
      setUserPreferences(preferences);

      if (preferences.supportPreferences?.voiceGuidance !== undefined) {
        setVoiceEnabled(preferences.supportPreferences.voiceGuidance);
      }
    }
  }, [presetMode]);

  // Initial Voice Welcome for Preset Modes
  useEffect(() => {
    if (!presetMode) return; // Only for preset modes

    if (presetMode === 'blind') {
      setTimeout(() => {
        speak("Welcome. Your voice dashboard is ready. Say 'Hello Assist' to begin.");
      }, 1000);
    }
  }, [presetMode, speak]);


  useEffect(() => {
    // SKIP POLLING IF PRESET MODE IS ACTIVE
    if (presetMode) return;

    // Load user preferences and configure dashboard
    const preferences = JSON.parse(localStorage.getItem('userPreferences') || '{}');
    // ... existing logic for normal loading ...
    // We already handled the "else" case in the previous useEffect for the initial load.
    // This effect is mainly for side effects of loading preferences which we can just keep minimal 
    // or rely on the polling effect for updates if we aren't using presetMode.

    // Configure interface based on interaction needs (Legacy check, can be kept for normal mode)
    const interactionNeeds = preferences.interactionStyles || [];
    const isVisuallyImpaired = preferences.adaptations?.voiceFirst || preferences.interactionNeeds?.cannotSeeClearly;

    if (isVisuallyImpaired && !presetMode) { // Only do this check if not preset, preset handles its own welcome
      // ... existing welcome logic ...
      setTimeout(() => {
        speak("Hello. Your dashboard is ready. Say 'Hello Assist' to begin.");
      }, 500);
    }
  }, [presetMode, speak]); // dependency on presetMode to avoid running if set

  // Configure speech recognition (Updated dependencies)
  useEffect(() => {
    // ... logic remains mostly same, but we need to ensure it uses the userPreferences we just set
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = window.webkitSpeechRecognition || window.SpeechRecognition;
      const recognition = new SpeechRecognition();

      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = 'en-US';

      recognition.onresult = (event) => {
        // ... existing result logic ...
        const current = event.resultIndex;
        const transcript = event.results[current][0].transcript.toLowerCase().trim();
        setLiveTranscript(transcript);
        console.log('Speech recognized:', transcript);
        const primaryTrigger = triggerWords.primary.toLowerCase();
        const startsWithTrigger = transcript.startsWith(primaryTrigger);
        const isExactTrigger = transcript === primaryTrigger;

        if (manualListenMode) {
          handleCommand(transcript);
          // Keep transcript visible for a moment
          setTimeout(() => setLiveTranscript(''), 3000);
          return;
        }

        if (startsWithTrigger) {
          setFeedback({ type: 'success', message: 'Trigger word detected!' });
          setLastCommandTime(Date.now());
          setFailedAttempts(0);

          if (isExactTrigger) {
            setManualListenMode(true);
            if (voiceEnabled) speak('I\'m listening...');
          } else {
            const commandPart = transcript.slice(primaryTrigger.length).trim();
            if (commandPart) {
              handleCommand(commandPart);
              // Keep transcript visible for a moment
              setTimeout(() => setLiveTranscript(''), 3000);
            }
          }
          return;
        }
      };

      recognition.onerror = (event) => {
        // ...
        if (event.error === 'no-speech') {
          setIsListening(false);
        }
      };

      recognition.onend = () => {
        // ...
        if (userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly) {
          try {
            recognition.start();
          } catch (error) {
            // ignore
          }
        } else {
          setIsListening(false);
        }
      };

      recognitionRef.current = recognition;

      // Auto-start listening
      if (userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly) {
        try {
          recognition.start();
          setIsListening(true);
        } catch (error) {
          // ignore
        }
      }
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [triggerWords, voiceEnabled, userPreferences, presetMode]); // Dependencies updated

  // Poll for real-time updates (DISABLED IN PRESET MODE)
  useEffect(() => {
    if (presetMode) return; // DISABLE POLLING

    const interval = setInterval(() => {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        fetch(`/api/active-profile/${user.id}`)
          .then(response => response.json())
          .then(profile => {
            // ... existing polling logic ...
            if (profile && profile.adaptations) {
              // Update state
              setUserPreferences({
                interactionNeeds: profile.interactionNeeds || {},
                supportPreferences: profile.supportPreferences || {},
                adaptations: profile.adaptations || {}
              });
              applyAdaptations(profile.adaptations || {});
            }
          })
          .catch(error => {
            console.error('Error polling for updates:', error);
          });
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [presetMode, voiceEnabled, userPreferences /* ... other deps ... */]);

  // Enhanced feedback with voice guidance and visual confirmations
  const handleCommand = (command) => {
    const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;
    const hasCognitiveSupport = userPreferences.interactionNeeds?.needsSimpleInterface;
    const hasTouchPreference = userPreferences.interactionNeeds?.comfortableWithTouch;
    const voiceGuidanceEnabled = userPreferences.supportPreferences?.voiceGuidance;
    const visualConfirmationsEnabled = userPreferences.supportPreferences?.visualConfirmations;
    const cmd = command.toLowerCase();

    // ---------------------------------------------------------
    // SPECIAL HANDLING FOR LIGHT (Using User's Strict API)
    // ---------------------------------------------------------
    if (cmd.includes('light')) {
      fetch('/api/light/speech', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ speechText: command }) // Send FULL phrase
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            // Update Local State based on the Normalized Command
            const isTurningOn = data.normalizedCommand === 'LIGHT_ON';
            setDevices(prev => ({
              ...prev,
              light: { ...prev.light, on: isTurningOn }
            }));

            // Success Feedback
            setScreenGlow('success');
            setTimeout(() => setScreenGlow(''), 1000);
            vibrate('success');

            // Voice Response
            if (voiceGuidanceEnabled && !isHearingImpaired) {
              const responseText = isTurningOn ? "Light is ON" : "Light is OFF";
              speak(responseText);
            }

            // Visual Confirmation
            if (visualConfirmationsEnabled) {
              setFeedback({
                type: 'success',
                message: `✅ Light ${isTurningOn ? 'ON' : 'OFF'}`
              });
            }
            setFailedAttempts(0);
            setLastCommandTime(Date.now());
          } else {
            // Fallback if backend returned error (e.g. unrecognized light command)
            handleGenericFailure(command);
          }
        })
        .catch(err => {
          console.error('Light API Error:', err);
          handleGenericFailure(command);
        });
      return; // Stop here, handled by specialized API
    }

    // Process other device commands (Fan, Door, Bell) - Legacy Logic
    let deviceFound = false;
    let deviceName = null;

    for (const [key, device] of Object.entries(devices)) {
      if (key === 'light') continue; // Skip light, handled above logic
      if (cmd.includes(device.label.toLowerCase())) {
        deviceFound = true;
        deviceName = device.label;
        toggleDevice(key);
        break;
      }
    }

    if (deviceFound) {
      handleGenericSuccess(deviceName, command);
    } else {
      handleGenericFailure(command);
    }
  };

  const handleGenericSuccess = (deviceName, command) => {
    // Track successful action for learning
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.id) {
      fetch('/api/track-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          action: 'device_toggle',
          success: true,
          command: command,
          device: deviceName
        })
      }).catch(error => console.log('Learning tracking error:', error));
    }

    // Success feedback
    setScreenGlow('success');
    setTimeout(() => setScreenGlow(''), 1000);
    vibrate('success');

    // Voice guidance
    const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;
    const voiceGuidanceEnabled = userPreferences.supportPreferences?.voiceGuidance;
    const hasCognitiveSupport = userPreferences.interactionNeeds?.needsSimpleInterface;

    if (voiceGuidanceEnabled && !isHearingImpaired) {
      if (hasCognitiveSupport) {
        speak('Good job!');
      } else {
        speak(`Command Recognized.`);
      }
    }

    if (userPreferences.supportPreferences?.visualConfirmations) {
      setFeedback({ type: 'success', message: `✅ ${deviceName} updated` });
    }
    setFailedAttempts(0);
    setLastCommandTime(Date.now());
  };

  const handleGenericFailure = (command) => {
    // Track failed action
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    if (user.id) {
      fetch('/api/track-action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          action: 'device_toggle',
          success: false,
          command: command,
          device: null
        })
      }).catch(error => console.log('Learning tracking error:', error));
    }

    // Error feedback
    const newFailures = failedAttempts + 1;
    setFailedAttempts(newFailures);
    setScreenGlow('error');
    setTimeout(() => setScreenGlow(''), 1000);
    vibrate('error');

    const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;
    const voiceGuidanceEnabled = userPreferences.supportPreferences?.voiceGuidance;

    if (voiceGuidanceEnabled && !isHearingImpaired) {
      speak('Command Not Recognized.');
    }
    if (userPreferences.supportPreferences?.visualConfirmations) {
      setFeedback({ type: 'error', message: '❌ Command not recognized' });
    }
  };

  const executeCommand = (intent) => {
    // Legacy support if needed, mostly unused now handled by handleCommand
    switch (intent) {
      case 'LIGHT_ON': toggleDevice('light', true); break;
      case 'LIGHT_OFF': toggleDevice('light', false); break;
      case 'FAN_ON': toggleDevice('fan'); break;
      case 'FAN_OFF': toggleDevice('fan'); break;
      case 'DOOR_OPEN': toggleDevice('door'); break;
      case 'DOOR_CLOSE': toggleDevice('door'); break;
      case 'BELL_RING': toggleDevice('bell'); break;
      case 'EMERGENCY': handleEmergency(); break;
      default: console.log('Unknown intent:', intent);
    }
  };

  const toggleDevice = (deviceName, forcedState = null) => {
    // ---------------------------------------------------------
    // SPECIAL HANDLING FOR LIGHT (Using User's Strict API)
    // ---------------------------------------------------------
    if (deviceName === 'light') {
      setDevices(prev => {
        const device = prev.light;
        // Determine new state: Use forcedState if provided, otherwise toggle
        const newState = forcedState !== null ? forcedState : !device.on;
        const apiCommand = newState ? 'LIGHT_ON' : 'LIGHT_OFF';

        // Call User's Strict API
        fetch('/api/light/command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            command: apiCommand,
            source: 'button_click'
          })
        }).catch(err => console.error('Light Button API Error:', err));

        return {
          ...prev,
          light: { ...device, on: newState }
        };
      });
      return;
    }

    // Legacy logic for other devices
    setDevices(prev => {
      const device = prev[deviceName];
      const newState = !device.on;

      // Update backend state (Old DB Way)
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      if (user.id) {
        fetch(`/api/users/${user.id}/device-state`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            deviceId: deviceName,
            deviceType: deviceName,
            state: newState ? 'on' : 'off',
            triggerSource: 'manual'
          })
        }).catch(err => console.error('Error syncing device state:', err));
      }

      return {
        ...prev,
        [deviceName]: {
          ...device,
          on: newState
        }
      };
    });
  };

  const handleEmergency = () => {
    // Turn on all devices for safety
    setDevices(prev => {
      const updated = {};
      Object.keys(prev).forEach(key => {
        updated[key] = { ...prev[key], on: true };
      });
      return updated;
    });

    speak('Help mode activated. Lights are on.');
    setFeedback({ type: 'success', message: 'Help mode activated' });
    setScreenGlow('emergency');
    vibrate('emergency');

    // In real app, this would alert guardian with timestamp
    console.log('Emergency alert sent to guardian at:', new Date().toISOString());
  };

  const handleLogout = () => {
    // Clear user data from localStorage
    localStorage.removeItem('user');
    localStorage.removeItem('userPreferences');

    // Stop any ongoing speech recognition
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    // Cancel any ongoing speech synthesis
    if (synthRef.current.speaking) {
      synthRef.current.cancel();
    }

    // Navigate to landing page
    navigate('/');
  };

  const handleUpdatePrimaryTrigger = () => {
    if (newTriggerWord.trim()) {
      setTriggerWords({
        ...triggerWords,
        primary: newTriggerWord.trim()
      });
      setNewTriggerWord('');
      if (voiceEnabled) {
        speak(`Primary trigger word updated to ${newTriggerWord.trim()}`);
      }
    }
  };

  const handleAddSecondaryTrigger = () => {
    if (newTriggerWord.trim() && !triggerWords.secondary.includes(newTriggerWord.trim())) {
      setTriggerWords({
        ...triggerWords,
        secondary: [...triggerWords.secondary, newTriggerWord.trim()]
      });
      setNewTriggerWord('');
      if (voiceEnabled) {
        speak(`Secondary trigger word ${newTriggerWord.trim()} added`);
      }
    }
  };

  const handleRemoveSecondaryTrigger = (word) => {
    setTriggerWords({
      ...triggerWords,
      secondary: triggerWords.secondary.filter(w => w !== word)
    });
    if (voiceEnabled) {
      speak(`Secondary trigger word ${word} removed`);
    }
  };

  const handleSwitchToGuardian = () => {
    // Update user role to guardian
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const updatedUser = {
      ...user,
      role: 'guardian'
    };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    navigate('/guardian-dashboard');
  };

  const startListening = () => {
    if (!recognitionRef.current) {
      setFeedback({ type: 'error', message: 'Speech recognition not available' });
      return;
    }

    setIsListening(true);
    setManualListenMode(true); // Enable push-to-talk mode
    setFeedback({ type: 'listening', message: 'Listening...' });

    try {
      recognitionRef.current.start();
    } catch (error) {
      console.error('Error starting recognition:', error);
      setIsListening(false);
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsListening(false);
  };

  const handleDeviceHover = (deviceName) => {
    const device = devices[deviceName];
    const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;

    // Enhanced hover-to-speak for users who cannot see clearly OR general voice enabled users
    if (voiceEnabled && !isHearingImpaired) {
      speak(`${device.label} is ${device.on ? 'On' : 'Off'}. Tap to turn ${device.on ? 'Off' : 'On'}.`);
    }

    setHoveredDevice(deviceName);
  };

  const handleDeviceLeave = () => {
    setHoveredDevice(null);
  };

  const handleElementHover = (description) => {
    const isVisionImpaired = userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly;
    // Only speak if vision impaired features are relevant or general voice enabled
    if (voiceEnabled && isVisionImpaired) {
      speak(description);
    }
  };

  return (
    <div className={`min-h-screen transition-all duration-500 relative overflow-hidden ${
      // Dynamic Accessibility Glow Effects
      screenGlow === 'emergency' ? 'glow-emergency bg-red-100' :
        screenGlow === 'success' ? 'glow-success bg-green-50' :
          screenGlow === 'error' ? 'glow-error bg-red-50' :
            (isListening && (userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly)) ? 'glow-listening bg-yellow-50' :
              userPreferences.adaptations?.highContrast ? 'bg-black' :
                userPreferences.adaptations?.silentMode ? 'bg-gray-900' :
                  'bg-gray-50'
      }`}
      style={{
        backgroundColor: userPreferences.adaptations?.highContrast ? '#000000' :
          userPreferences.adaptations?.silentMode ? '#1a1a1a' : undefined,
        color: userPreferences.adaptations?.highContrast ? '#ffffff' :
          userPreferences.adaptations?.silentMode ? '#ffffff' : undefined,
        fontSize: userPreferences.adaptations?.largeText ? '24px' :
          userPreferences.adaptations?.minimalUI ? '28px' : undefined,
        '--mic-display': userPreferences.adaptations?.hideMicIcons ? 'none' : 'block',
        '--ui-complexity': userPreferences.adaptations?.minimalUI ? 'minimal' : 'normal',
        '--touch-target-size': userPreferences.adaptations?.largeTouchTargets || userPreferences.adaptations?.touchPriority ? '80px' : '48px',
        '--button-size': userPreferences.adaptations?.largeButtons || userPreferences.adaptations?.minimalUI ? '100px' : '48px',
        '--icon-size': userPreferences.adaptations?.largeIcons ? '64px' : '24px',
        '--spacing-large': userPreferences.adaptations?.clearSpacing ? '32px' : '16px',
        '--spacing-xl': userPreferences.adaptations?.clearSpacing ? '48px' : '24px',
        '--non-essential-display': userPreferences.adaptations?.minimalUI ? 'none' : 'block',
        '--technical-display': userPreferences.adaptations?.minimalUI ? 'none' : 'block',
        '--decorations-display': userPreferences.adaptations?.minimalUI ? 'none' : 'block',
        '--clutter-opacity': userPreferences.adaptations?.minimalUI ? '0' : '1',
        '--visual-opacity': userPreferences.adaptations?.visualSecondary ? '0.3' : '1',
        '--focus-outline': userPreferences.adaptations?.voiceFirst ? '3px solid #ffff00' : '2px solid #3b82f6',
        '--feedback-text-size': userPreferences.adaptations?.largeTextMessages ? '32px' : '16px',
        '--feedback-padding': userPreferences.adaptations?.largeTextMessages ? '20px' : '12px',
        '--feedback-border': userPreferences.adaptations?.largeTextMessages ? '4px solid' : '2px solid',
        '--success-indicator': userPreferences.adaptations?.lightIndicators ? '#00ff00' : '#10b981',
        '--error-indicator': userPreferences.adaptations?.lightIndicators ? '#ff0000' : '#ef4444',
        '--indicator-size': userPreferences.adaptations?.lightIndicators ? '24px' : '16px',
        // Background colors for high contrast/silent modes
        backgroundColor: userPreferences.adaptations?.highContrast ? '#000000' :
          userPreferences.adaptations?.silentMode ? '#1a1a1a' : undefined,
        border: (userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly) && isListening
          ? '4px solid #facc15'
          : screenGlow === 'success' ? '4px solid #22c55e' :
            screenGlow === 'error' ? '4px solid #ef4444' :
              screenGlow === 'emergency' ? '4px solid #dc2626' : undefined
      }}>
      {/* Screen reader announcements */}
      <div className="sr-announcement" aria-live="polite" aria-atomic="true">
        {feedback.message && feedback.message}
      </div>

      {/* Header */}
      <header className={`shadow-sm border-b transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'bg-black border-white' :
        userPreferences.adaptations?.silentMode ? 'bg-gray-900 border-gray-700' :
          'bg-white border-gray-200'
        }`}
        style={{ display: userPreferences.adaptations?.minimalUI ? 'none' : 'block' }}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4"
          style={{ padding: userPreferences.adaptations?.clearSpacing ? '32px' : '16px 0' }}>
          <div className="flex items-center justify-between"
            style={{ gap: userPreferences.adaptations?.clearSpacing ? '48px' : '16px' }}>
            <h1 className={`font-bold transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'text-white text-4xl' :
              userPreferences.adaptations?.silentMode ? 'text-white text-3xl' :
                userPreferences.adaptations?.minimalUI ? 'text-5xl' :
                  'text-2xl text-gray-900'
              }`}
              style={{ fontSize: userPreferences.adaptations?.largeText ? '32px' : undefined }}>
              {userPreferences.adaptations?.minimalUI ? 'Control' : 'Smart Home Dashboard'}
            </h1>

            <div className="flex items-center space-x-4"
              style={{ gap: userPreferences.adaptations?.clearSpacing ? '32px' : '16px' }}>
              {/* Voice Status Indicator */}
              <div className={`flex items-center space-x-2 px-3 py-1 rounded-lg transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'bg-gray-900 text-white' :
                userPreferences.adaptations?.silentMode ? 'bg-gray-800 text-white' :
                  voiceEnabled ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-600'
                }`}
                style={{
                  display: userPreferences.adaptations?.minimalUI ? 'none' : 'flex',
                  padding: userPreferences.adaptations?.largeTextMessages ? '20px' : '12px'
                }}>
                <Volume2 size={userPreferences.adaptations?.largeIcons ? 32 : 20} />
                <span style={{ fontSize: userPreferences.adaptations?.largeText ? '20px' : '14px' }}>
                  {voiceEnabled ? 'Voice On' : 'Voice Off'}
                </span>
              </div>

              {/* Guardian Switch Button */}
              <button
                onClick={handleSwitchToGuardian}
                className={`p-2 rounded-lg transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'bg-gray-900 text-white hover:bg-gray-800' :
                  userPreferences.adaptations?.silentMode ? 'bg-gray-800 text-white hover:bg-gray-700' :
                    'p-2 rounded-lg hover:bg-gray-100'
                  }`}
                style={{
                  width: userPreferences.adaptations?.largeButtons ? '80px' : '40px',
                  height: userPreferences.adaptations?.largeButtons ? '80px' : '40px',
                  display: userPreferences.adaptations?.minimalUI ? 'none' : 'block'
                }}
                aria-label="Switch to Guardian Dashboard"
              >
                <Users size={userPreferences.adaptations?.largeIcons ? 32 : 20}
                  style={{ color: userPreferences.adaptations?.highContrast ? '#ffffff' : undefined }} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8"
        style={{ padding: userPreferences.adaptations?.clearSpacing ? '48px' : '32px 0' }}>
        {/* Welcome Message */}
        <div className="text-center mb-8"
          style={{ display: userPreferences.adaptations?.minimalUI ? 'none' : 'block' }}>
          <p className={`transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'text-white text-2xl' :
            userPreferences.adaptations?.silentMode ? 'text-white text-xl' :
              'text-xl text-gray-700'
            }`}
            style={{ fontSize: userPreferences.adaptations?.largeText ? '28px' : undefined }}>
            {userPreferences.adaptations?.gentleLanguage ?
              "You're doing great! What would you like to do?" :
              "I'm ready. What would you like to do?"}
          </p>
        </div>

        {/* Guide/Help Section */}
        {showGuide && (
          <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">User Guide</h3>
            <p className="text-blue-800 mb-2">Say the trigger word, then your command. You can speak naturally.</p>
            <button
              onClick={() => setShowGuide(false)}
              className="text-blue-600 hover:text-blue-800 text-sm"
            >
              Hide guide
            </button>
          </div>
        )}

        {/* Confidence Mode Indicator */}
        {confidenceMode && (
          <div className="mb-6 p-4 bg-orange-50 border border-orange-200 rounded-lg">
            <h3 className="font-semibold text-orange-900 mb-2">Confidence Mode Active</h3>
            <p className="text-orange-800">Let's do this together. Take your time.</p>
          </div>
        )}

        {/* Feedback Display */}
        {feedback.message && (
          <div className={`mb-6 p-4 rounded-lg border-2 text-center ${feedback.type === 'success' ? 'success-feedback' :
            feedback.type === 'error' ? 'error-feedback' :
              'listening-mode'
            }`}>
            <p className="text-lg font-medium">
              {feedback.message}
            </p>
          </div>
        )}

        {/* Live Transcript Display */}
        {liveTranscript && (
          <div className="mb-6 text-center animate-pulse">
            <p className="text-sm text-gray-500 mb-1 font-medium">Hearing:</p>
            <span className="inline-block px-6 py-3 bg-blue-100 text-blue-900 rounded-full text-2xl font-bold border-2 border-blue-300 shadow-md">
              "{liveTranscript}"
            </span>
          </div>
        )}

        {/* Large Typing Input - Always Visible for Hearing Impaired Users */}
        <div className="mb-8">
          <div className={`bg-white rounded-lg p-6 border-2 transition-all duration-500 ${userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly
            ? 'border-gray-400 shadow-lg'
            : 'border-gray-300'
            }`}
            style={{
              padding: userPreferences.adaptations?.largeTextMessages ? '32px' : '24px',
              display: userPreferences.adaptations?.hideTypingInput ? 'none' : 'block'
            }}>
            <label className={`block font-medium mb-3 transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'text-black text-xl' :
              userPreferences.adaptations?.silentMode ? 'text-gray-900 text-lg' :
                'text-gray-700 text-lg'
              }`}
              style={{ fontSize: userPreferences.adaptations?.largeText ? '24px' : undefined }}>
              Type your command:
            </label>
            <input
              type="text"
              value={typingInput}
              onChange={(e) => setTypingInput(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && typingInput.trim()) {
                  handleCommand(typingInput);
                  setTypingInput('');
                }
              }}
              className={`w-full border-2 rounded-lg focus:outline-none focus:ring-2 transition-all duration-500 ${userPreferences.adaptations?.highContrast ? 'bg-white border-black text-black focus:border-black focus:ring-black' :
                userPreferences.adaptations?.silentMode ? 'bg-gray-800 border-gray-600 text-white focus:border-gray-500 focus:ring-gray-500' :
                  'bg-white border-gray-300 text-gray-900 focus:border-accessibility-focus focus:ring-accessibility-focus'
                }`}
              style={{
                padding: userPreferences.adaptations?.largeTextMessages ? '24px' : '16px',
                fontSize: userPreferences.adaptations?.largeText ? '28px' : '20px',
                minHeight: userPreferences.adaptations?.largeTextMessages ? '80px' : '60px'
              }}
              placeholder="Type your command here..."
              aria-label="Type your command and press Enter"
            />
            <button
              onClick={() => {
                if (typingInput.trim()) {
                  handleCommand(typingInput);
                  setTypingInput('');
                }
              }}
              className={`mt-4 px-6 py-3 rounded-lg transition-all duration-500 font-medium ${userPreferences.adaptations?.highContrast ? 'bg-black text-white hover:bg-gray-800' :
                userPreferences.adaptations?.silentMode ? 'bg-gray-700 text-white hover:bg-gray-600' :
                  'bg-accessibility-focus text-white hover:bg-blue-700'
                }`}
              style={{
                padding: userPreferences.adaptations?.largeTextMessages ? '20px 32px' : '12px 24px',
                fontSize: userPreferences.adaptations?.largeText ? '24px' : '16px',
                minHeight: userPreferences.adaptations?.largeButtons ? '80px' : '48px'
              }}
            >
              Send Command
            </button>
          </div>
        </div>

        {/* Voice Control Button */}
        <div className="flex justify-center mb-8">
          {(() => {
            const hasSpeechDifficulty = userPreferences.interactionNeeds?.difficultySpeaking;
            const hasCognitiveSupport = userPreferences.interactionNeeds?.needsSimpleInterface;
            const hasTouchPreference = userPreferences.interactionNeeds?.comfortableWithTouch;

            // Hide or de-emphasize voice button for users with difficulty speaking
            if (hasSpeechDifficulty) {
              return null; // Completely hide for difficulty speaking
            } else if (hasTouchPreference) {
              // Voice becomes secondary for touch-first users
              return (
                <button
                  onClick={isListening ? stopListening : startListening}
                  onMouseEnter={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  onFocus={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  className={`clickable-large opacity-30 ${isListening
                    ? 'bg-purple-300 hover:bg-purple-400 animate-pulse'
                    : 'bg-purple-200 hover:bg-purple-300'
                    } text-purple-800 rounded-full transition-all duration-200`}
                  aria-label={isListening ? 'Stop listening (optional)' : 'Start voice control (optional)'}
                  style={{ width: '50px', height: '50px' }}
                >
                  {isListening ? <MicOff size={24} /> : <Mic size={24} />}
                </button>
              );
            } else if (hasCognitiveSupport) {
              return (
                <button
                  onClick={isListening ? stopListening : startListening}
                  onMouseEnter={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  onFocus={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  className={`clickable-large opacity-50 ${isListening
                    ? 'bg-gray-400 hover:bg-gray-500 animate-pulse'
                    : 'bg-gray-300 hover:bg-gray-400'
                    } text-white rounded-full transition-all duration-200`}
                  aria-label={isListening ? 'Stop listening' : 'Start voice control (optional)'}
                  style={{ width: '60px', height: '60px' }}
                >
                  {isListening ? <MicOff size={32} /> : <Mic size={32} />}
                </button>
              );
            } else {
              return (
                <button
                  onClick={isListening ? stopListening : startListening}
                  onMouseEnter={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  onFocus={() => handleElementHover(isListening ? 'Stop listening' : 'Start voice control')}
                  className={`clickable-large ${isListening
                    ? 'bg-red-500 hover:bg-red-600 animate-pulse'
                    : 'bg-accessibility-focus hover:bg-blue-700'
                    } text-white rounded-full transition-all duration-200`}
                  aria-label={isListening ? 'Stop listening' : 'Start voice control'}
                >
                  {isListening ? <MicOff size={48} /> : <Mic size={48} />}
                </button>
              );
            }
          })()}
        </div>

        {/* Touch Instructions for Touch-First Users */}
        {userPreferences.interactionNeeds?.comfortableWithTouch && (
          <div className="mb-8 text-center">
            <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-4">
              <p className="text-purple-800 text-lg font-medium">
                👆 Tap any device to turn it ON or OFF
              </p>
              <p className="text-purple-600 text-sm mt-2">
                Voice control is available but optional
              </p>
            </div>
          </div>
        )}

        {/* Suggested Commands for Speech Impaired */}
        {(userPreferences.interactionNeeds?.difficultySpeaking || userPreferences.interactionNeeds?.needsSimpleInterface) && (
          <div className="mb-8">
            <h3 className={`font-medium mb-3 ${userPreferences.interactionNeeds?.needsSimpleInterface ? 'text-2xl' : 'text-lg'
              } ${userPreferences.adaptations?.highContrast ? 'text-white' : 'text-gray-700'
              }`}>
              {userPreferences.interactionNeeds?.needsSimpleInterface ? 'Quick Actions:' : 'Quick Commands:'}
            </h3>
            <div className={`grid gap-3 ${userPreferences.interactionNeeds?.needsSimpleInterface ? 'grid-cols-2' : 'grid-cols-2 md:grid-cols-4'
              }`}>
              {suggestedCommands.map((cmd, index) => (
                <button
                  key={index}
                  onClick={() => handleCommand(cmd)}
                  className={`p-3 rounded-lg font-medium transition-all duration-200 ${userPreferences.interactionNeeds?.needsSimpleInterface
                    ? 'p-6 text-xl bg-green-100 hover:bg-green-200 border-2 border-green-300'
                    : 'p-3 bg-gray-100 hover:bg-gray-200 text-sm'
                    } ${userPreferences.adaptations?.highContrast ? 'bg-black text-white border-white' : ''
                    }`}
                  style={{
                    minHeight: userPreferences.interactionNeeds?.needsSimpleInterface ? '80px' : 'auto',
                    fontSize: userPreferences.interactionNeeds?.needsSimpleInterface ? '20px' : undefined
                  }}
                >
                  {cmd}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Device Control Grid */}
        <div className={`grid gap-6 mb-8 ${shouldSimplifyInterface()
          ? 'grid-cols-1 max-w-md mx-auto'  // Only 1-2 actions per screen
          : 'grid-cols-2 md:grid-cols-4'
          }`}>
          {Object.entries(devices).map(([key, device]) => {
            const Icon = device.icon;
            const isActive = device.on;
            const isHovered = hoveredDevice === key;
            const isVeryLarge = userPreferences?.interactionStyles?.includes('needs-simple-interface');
            const isVisuallyImpaired = userPreferences.adaptations?.voiceFirst || userPreferences.interactionNeeds?.cannotSeeClearly;
            const isHearingImpaired = userPreferences.adaptations?.silentMode || userPreferences.interactionNeeds?.cannotHearClearly;
            const hasCognitiveSupport = userPreferences.interactionNeeds?.needsSimpleInterface;
            const hasTouchPreference = userPreferences.interactionNeeds?.comfortableWithTouch;
            const isSimplified = shouldSimplifyInterface();

            return (
              <button
                key={key}
                onClick={() => toggleDevice(key)}
                onMouseEnter={() => handleDeviceHover(key)}
                onMouseLeave={handleDeviceLeave}
                onFocus={() => handleDeviceHover(key)}
                onBlur={handleDeviceLeave}
                onTouchStart={() => handleDeviceHover(key)}
                onTouchEnd={handleDeviceLeave}
                className={`device-btn transition-all duration-300 ${isActive ? 'active' : ''
                  } ${isHovered ? 'scale-105' : ''} ${isSimplified ? 'w-80 h-80' : hasTouchPreference ? 'w-72 h-72' : hasCognitiveSupport ? 'w-64 h-64' : isVeryLarge ? 'w-48 h-48' : 'w-32 h-32'
                  } ${isVisuallyImpaired ? 'ring-4 ring-yellow-400' : ''
                  } ${isHearingImpaired ? 'ring-4 ring-blue-400' : ''
                  } ${hasCognitiveSupport ? 'ring-4 ring-green-400' : ''
                  } ${hasTouchPreference ? 'ring-4 ring-purple-400' : ''
                  } ${isSimplified ? 'ring-4 ring-orange-400' : ''
                  }`}
                style={{
                  width: isSimplified ? '320px' : hasTouchPreference ? '288px' : hasCognitiveSupport ? '256px' : isHearingImpaired ? '150px' : isVisuallyImpaired ? '120px' : isVeryLarge ? '192px' : '128px',
                  height: isSimplified ? '320px' : hasTouchPreference ? '288px' : hasCognitiveSupport ? '256px' : isHearingImpaired ? '150px' : isVisuallyImpaired ? '120px' : isVeryLarge ? '192px' : '128px',
                  fontSize: isSimplified ? '40px' : hasTouchPreference ? '36px' : hasCognitiveSupport ? '32px' : isHearingImpaired ? '24px' : isVisuallyImpaired ? '20px' : undefined,
                  backgroundColor: isSimplified ? '#fed7aa' : hasTouchPreference ? '#faf5ff' : hasCognitiveSupport ? '#f0fdf4' : undefined,
                  borderColor: isSimplified ? '#f59e0b' : hasTouchPreference ? '#9333ea' : hasCognitiveSupport ? '#22c55e' : undefined,
                  // Touch-specific styles
                  WebkitTapHighlightColor: hasTouchPreference ? 'rgba(147, 51, 234, 0.3)' : isSimplified ? 'rgba(245, 158, 11, 0.3)' : undefined,
                  touchAction: 'manipulation',
                  cursor: hasTouchPreference || isSimplified ? 'pointer' : undefined
                }}
                aria-label={`${device.label}, currently ${isActive ? 'on' : 'off'}, tap to toggle. ${isVisuallyImpaired ? 'Hover for voice description.' : ''}`}
                role="button"
                tabIndex={0}
              >
                <Icon
                  size={isSimplified ? 160 : hasTouchPreference ? 140 : hasCognitiveSupport ? 120 : isHearingImpaired ? 80 : isVeryLarge ? 64 : 48}
                  className={isActive ? 'text-green-600' : 'text-gray-600'}
                />
                <span className={`mt-2 font-medium ${isActive ? 'text-green-800' : 'text-gray-800'
                  } ${isVeryLarge ? 'text-xl' : 'text-base'} ${isHearingImpaired ? 'text-2xl' : ''
                  } ${hasCognitiveSupport ? 'text-3xl' : ''
                  } ${hasTouchPreference ? 'text-4xl' : ''
                  } ${isSimplified ? 'text-5xl' : ''
                  }`}>
                  {device.label}
                </span>
                <span className={`text-sm ${isActive ? 'text-green-600' : 'text-gray-500'
                  } ${isVeryLarge ? 'text-lg' : 'text-sm'} ${isHearingImpaired ? 'text-xl' : ''
                  } ${hasCognitiveSupport ? 'text-2xl' : ''
                  } ${hasTouchPreference ? 'text-3xl' : ''
                  } ${isSimplified ? 'text-4xl' : ''
                  }`}>
                  {isSimplified ? (isActive ? '✓ ON' : '○ OFF') : hasTouchPreference ? (isActive ? '✓ ON' : '○ OFF') : (isActive ? 'ON' : 'OFF')}
                </span>
                {hasTouchPreference && (
                  <div className="mt-2 text-purple-600 text-lg font-medium">
                    Tap to {isActive ? 'Turn Off' : 'Turn On'}
                  </div>
                )}
                {isSimplified && (
                  <div className="mt-2 text-orange-600 text-xl font-medium">
                    Tap to {isActive ? 'Turn Off' : 'Turn On'}
                  </div>
                )}
              </button>
            );
          })}
        </div>

        {/* Personalized Learning Suggestions */}
        {personalizedSuggestions.length > 0 && userPreferences.supportPreferences?.personalizedLearning && (
          <div className="mb-8">
            <h3 className={`font-medium mb-3 ${shouldSimplifyInterface() ? 'text-2xl' : 'text-lg'
              } ${userPreferences.adaptations?.highContrast ? 'text-white' : 'text-gray-700'
              }`}>
              📚 Suggested for You:
            </h3>
            <div className={`grid gap-3 ${shouldSimplifyInterface() ? 'grid-cols-1' : 'grid-cols-2 md:grid-cols-3'
              }`}>
              {personalizedSuggestions.slice(0, shouldSimplifyInterface() ? 2 : 6).map((suggestion, index) => (
                <button
                  key={index}
                  onClick={() => handleCommand(suggestion.text)}
                  className={`p-3 rounded-lg font-medium transition-all duration-200 ${suggestion.type === 'phrase'
                    ? 'bg-blue-100 hover:bg-blue-200 border-2 border-blue-300'
                    : 'bg-green-100 hover:bg-green-200 border-2 border-green-300'
                    } ${userPreferences.adaptations?.highContrast ? 'bg-black text-white border-white' : ''
                    }`}
                  style={{
                    minHeight: shouldSimplifyInterface() ? '80px' : 'auto',
                    fontSize: shouldSimplifyInterface() ? '20px' : undefined
                  }}
                >
                  {suggestion.text}
                  <div className="text-xs mt-1 opacity-75">
                    {suggestion.usage} uses
                  </div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Emergency Button - Always visible */}
        <div className="flex justify-center">
          <button
            onClick={handleEmergency}
            onMouseEnter={() => handleElementHover('Emergency Help Button. Double tap or click to alert guardian.')}
            onFocus={() => handleElementHover('Emergency Help Button. Double tap or click to alert guardian.')}
            className="px-8 py-4 bg-red-600 text-white text-lg font-semibold rounded-lg hover:bg-red-700 transition-colors"
            aria-label="Emergency help"
          >
            🆘 Help / Emergency
          </button>
        </div>

        {/* Instructions */}
        <div className="mt-12 bg-white rounded-lg p-6 border border-gray-200">
          <h2 className="text-lg font-semibold text-gray-900 mb-3">How to use:</h2>
          <ul className="text-gray-600 space-y-2">
            <li>• Say "{triggerWords.primary}" to start voice control</li>
            <li>• Try commands like "Turn on light" or "Turn off fan"</li>
            <li>• Click device buttons to control them directly</li>
            <li>• Say "Help" in case of emergency</li>
            <li>• Say "Guide" to hear instructions again</li>
          </ul>
        </div>
      </main>

      {/* Trigger Word Settings Modal */}
      {showTriggerSettings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Trigger Word Settings</h2>
                <button
                  onClick={() => setShowTriggerSettings(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <LogOut size={24} />
                </button>
              </div>
              <p className="text-gray-600 mt-2">
                Customize the words that activate voice control
              </p>
            </div>

            <div className="p-6 space-y-6">
              {/* Primary Trigger Word */}
              <div className="p-4 bg-blue-50 rounded-lg">
                <h3 className="font-semibold text-blue-900 mb-3">Primary Trigger Word</h3>
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex-1 px-4 py-3 bg-white border-2 border-blue-200 rounded-lg">
                    <span className="text-lg font-medium text-blue-900">{triggerWords.primary}</span>
                  </div>
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="New primary trigger word"
                    value={newTriggerWord}
                    onChange={(e) => setNewTriggerWord(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    onClick={handleUpdatePrimaryTrigger}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    Update
                  </button>
                </div>
              </div>

              {/* Secondary Trigger Words */}
              <div className="p-4 bg-green-50 rounded-lg">
                <h3 className="font-semibold text-green-900 mb-3">Secondary Trigger Words</h3>
                <div className="flex flex-wrap gap-2 mb-3">
                  {triggerWords.secondary.map((word, index) => (
                    <div key={index} className="flex items-center gap-2 px-3 py-1 bg-white border border-green-200 rounded-full">
                      <span className="text-sm font-medium text-green-900">{word}</span>
                      <button
                        onClick={() => handleRemoveSecondaryTrigger(word)}
                        className="text-green-600 hover:text-red-600"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Add secondary trigger word"
                    value={newTriggerWord}
                    onChange={(e) => setNewTriggerWord(e.target.value)}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                  />
                  <button
                    onClick={handleAddSecondaryTrigger}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                  >
                    Add
                  </button>
                </div>
              </div>

              {/* Help Text */}
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h4 className="font-semibold text-yellow-900 mb-2">How trigger words work:</h4>
                <ul className="text-sm text-yellow-800 space-y-1">
                  <li>• Primary trigger: Main activation word for voice control</li>
                  <li>• Secondary triggers: Additional words that work too</li>
                  <li>• Emergency words: "Help" and "Emergency" always work</li>
                  <li>• Use words that are comfortable and easy to remember</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserDashboard;
