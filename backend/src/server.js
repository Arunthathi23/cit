const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const sqlite3 = require('sqlite3').verbose();
const { v4: uuidv4 } = require('uuid');
const { SerialPort } = require('serialport');
const { ReadlineParser } = require('@serialport/parser-readline');

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Database setup
const db = new sqlite3.Database('./speech_command_system.db', (err) => {
  if (err) {
    console.error('Error opening database:', err.message);
  } else {
    console.log('Connected to SQLite database');
    initializeTables();
    initSerialConnection(); // Initialize Serial Port after DB
  }
});

// Serial Port Logic
let arduinoPort = null;
let isReconnecting = false;

async function initSerialConnection() {
  if (arduinoPort && arduinoPort.isOpen) return;
  if (isReconnecting) return;

  isReconnecting = true;
  try {
    const ports = await SerialPort.list();
    // console.log('Available ports:', ports.map(p => p.path).join(', '));

    // PRIORITY SEARCH STRATEGY
    // 1. Exact Match for COM13 (User confirmed port)
    // 2. Manufacturer includes 'Arduino'
    // 3. Fallback: Generic fallbacks

    let arduino = ports.find(p => p.path === 'COM13');

    if (!arduino) {
      arduino = ports.find(p => p.manufacturer && p.manufacturer.includes('Arduino'));
    }

    if (!arduino) {
      // Fallback: Exclude specific bad ports if known, or pick first COM/USB
      arduino = ports.find(p =>
        (p.path.includes('USB') || p.path.includes('COM')) &&
        p.path !== 'COM1' // Avoid internal port often found on Windows
      );
    }

    if (arduino) {
      console.log(`Attempting to connect to Arduino on ${arduino.path}...`);
      arduinoPort = new SerialPort({ path: arduino.path, baudRate: 9600 });

      const parser = arduinoPort.pipe(new ReadlineParser({ delimiter: '\n' }));

      arduinoPort.on('open', () => {
        console.log(`Serial Port ${arduino.path} Opened`);
        isReconnecting = false;
        // Flash to confirm connection
        setTimeout(() => arduinoPort.write('LIGHT_ON\n'), 1000);
        setTimeout(() => arduinoPort.write('LIGHT_OFF\n'), 1500);
      });

      parser.on('data', data => {
        console.log('Arduino says:', data);
      });

      arduinoPort.on('error', err => {
        console.error('Serial Port Error:', err.message);
        if (arduinoPort && arduinoPort.isOpen) arduinoPort.close();
        scheduleReconnect();
      });

      arduinoPort.on('close', () => {
        console.log('Serial Port Closed. Reconnecting...');
        scheduleReconnect();
      });

    } else {
      console.log('No Arduino found. Retrying in 5s...');
      scheduleReconnect();
    }
  } catch (err) {
    console.error('Failed to initialize Serial connection:', err.message);
    scheduleReconnect();
  }
}

function scheduleReconnect() {
  arduinoPort = null;
  setTimeout(() => {
    isReconnecting = false;
    initSerialConnection();
  }, 5000);
}

// Initialize database tables
function initializeTables() {
  // Users table
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT UNIQUE NOT NULL,
    care_link_id TEXT UNIQUE NOT NULL,
    qr_reference TEXT,
    default_profile TEXT DEFAULT 'neutral',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // Guardians table
  db.run(`CREATE TABLE IF NOT EXISTS guardians (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    is_primary BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )`);

  // User-Guardian links (enhanced)
  db.run(`CREATE TABLE IF NOT EXISTS user_guardian_links (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    guardian_id TEXT NOT NULL,
    permissions TEXT DEFAULT 'read_write',
    is_active BOOLEAN DEFAULT TRUE,
    linked_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (guardian_id) REFERENCES guardians (id)
  )`);

  // Interaction needs configuration
  db.run(`CREATE TABLE IF NOT EXISTS interaction_needs_v2 (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    guardian_id TEXT NOT NULL,
    vision_support BOOLEAN DEFAULT FALSE,
    hearing_support BOOLEAN DEFAULT FALSE,
    speech_support BOOLEAN DEFAULT FALSE,
    cognitive_support BOOLEAN DEFAULT FALSE,
    touch_preference BOOLEAN DEFAULT FALSE,
    needs TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (guardian_id) REFERENCES guardians (id)
  )`);

  // Support preferences configuration
  db.run(`CREATE TABLE IF NOT EXISTS support_preferences_v2 (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    guardian_id TEXT NOT NULL,
    voice_guidance BOOLEAN DEFAULT FALSE,
    visual_confirmations BOOLEAN DEFAULT FALSE,
    simplified_interface BOOLEAN DEFAULT FALSE,
    personalized_learning BOOLEAN DEFAULT FALSE,
    preferences TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (guardian_id) REFERENCES guardians (id)
  )`);

  // Active interaction profile (computed)
  db.run(`CREATE TABLE IF NOT EXISTS active_interaction_profiles (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    profile_data TEXT,
    computed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Device state management (real-time)
  db.run(`CREATE TABLE IF NOT EXISTS device_states (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    device_id TEXT NOT NULL,
    device_type TEXT NOT NULL,
    current_state TEXT NOT NULL,
    last_changed_time DATETIME DEFAULT CURRENT_TIMESTAMP,
    last_trigger_source TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Command ingestion pipeline
  db.run(`CREATE TABLE IF NOT EXISTS command_pipeline (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    raw_input TEXT NOT NULL,
    input_type TEXT NOT NULL,
    intent TEXT,
    confidence_score REAL DEFAULT 0.0,
    processed BOOLEAN DEFAULT FALSE,
    timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Command mappings (guardian-defined)
  db.run(`CREATE TABLE IF NOT EXISTS command_mappings (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    guardian_id TEXT NOT NULL,
    custom_phrase TEXT NOT NULL,
    intent TEXT NOT NULL,
    priority INTEGER DEFAULT 1,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id),
    FOREIGN KEY (guardian_id) REFERENCES guardians (id)
  )`);

  // User behavior patterns
  db.run(`CREATE TABLE IF NOT EXISTS user_behavior_patterns (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    phrase TEXT NOT NULL,
    frequency INTEGER DEFAULT 1,
    last_used DATETIME DEFAULT CURRENT_TIMESTAMP,
    suggested_intent TEXT,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Confidence mode tracking
  db.run(`CREATE TABLE IF NOT EXISTS confidence_mode_tracking (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    consecutive_failures INTEGER DEFAULT 0,
    last_silence_duration INTEGER DEFAULT 0,
    undo_requests INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT FALSE,
    activated_at DATETIME,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Emergency events
  db.run(`CREATE TABLE IF NOT EXISTS emergency_events (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    trigger_type TEXT NOT NULL,
    trigger_source TEXT NOT NULL,
    resolved_at DATETIME,
    guardian_notified BOOLEAN DEFAULT FALSE,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  // Usage analytics (privacy-safe)
  // Usage analytics (privacy-safe)
  db.run(`CREATE TABLE IF NOT EXISTS usage_analytics_v2 (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    date DATE NOT NULL,
    preferred_input_mode TEXT,
    total_commands INTEGER DEFAULT 0,
    successful_commands INTEGER DEFAULT 0,
    failed_commands INTEGER DEFAULT 0,
    emergency_count INTEGER DEFAULT 0,
    peak_usage_hour INTEGER,
    FOREIGN KEY (user_id) REFERENCES users (id)
  )`);

  console.log('Enhanced database tables initialized');
}

// Routes
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Inclusive Speech Command System API is running' });
});

// Personalized Learning System
const userLearningProfiles = new Map(); // Store learning data in memory for demo

// Compute Active Interaction Profile
function computeActiveInteractionProfile(userId) {
  const stmt = db.prepare(`
    SELECT 
      interaction_needs.vision_support,
      interaction_needs.hearing_support,
      interaction_needs.speech_support,
      interaction_needs.cognitive_support,
      interaction_needs.touch_preference,
      support_preferences.voice_guidance,
      support_preferences.visual_confirmations,
      support_preferences.simplified_interface,
      support_preferences.personalized_learning
    FROM interaction_needs
    LEFT JOIN support_preferences ON interaction_needs.user_id = support_preferences.user_id
    WHERE interaction_needs.user_id = ?
  `);

  const data = stmt.get(userId);
  if (!data) {
    return {
      userId,
      interactionNeeds: {
        cannotSeeClearly: false,
        cannotHearClearly: false,
        difficultySpeaking: false,
        needsSimpleInterface: false,
        comfortableWithTouch: false
      },
      supportPreferences: {
        voiceGuidance: false,
        visualConfirmations: false,
        simplifiedInterface: false,
        personalizedLearning: false
      },
      adaptations: {}
    };
  }

  const profile = {
    userId,
    interactionNeeds: {
      cannotSeeClearly: data.vision_support || false,
      cannotHearClearly: data.hearing_support || false,
      difficultySpeaking: data.speech_support || false,
      needsSimpleInterface: data.cognitive_support || false,
      comfortableWithTouch: data.touch_preference || false
    },
    supportPreferences: {
      voiceGuidance: data.voice_guidance || false,
      visualConfirmations: data.visual_confirmations || false,
      simplifiedInterface: data.simplified_interface || false,
      personalizedLearning: data.personalized_learning || false
    },
    adaptations: {}
  };

  // Compute adaptations based on needs and preferences
  if (profile.interactionNeeds.cannotSeeClearly) {
    profile.adaptations.voiceFirst = true;
    profile.adaptations.highContrast = true;
    profile.adaptations.largeText = true;
    profile.adaptations.spokenFeedback = true;
    profile.adaptations.visualSecondary = true;
    profile.adaptations.welcomeMessage = true;
    profile.adaptations.announceTriggerWord = true;
  }

  if (profile.interactionNeeds.cannotHearClearly) {
    profile.adaptations.silentMode = true;
    profile.adaptations.visualFeedback = true;
    profile.adaptations.hapticFeedback = true;
    profile.adaptations.noAudio = true;
    profile.adaptations.largeTextMessages = true;
    profile.adaptations.lightIndicators = true;
    profile.adaptations.vibrationPatterns = true;
    profile.adaptations.visualPhysicalOnly = true;
  }

  if (profile.interactionNeeds.difficultySpeaking) {
    profile.adaptations.noVoiceInput = true;
    profile.adaptations.touchFirst = true;
    profile.adaptations.gestureControls = true;
    profile.adaptations.hideMicIcons = true;
    profile.adaptations.alternativeInputs = true;
    profile.adaptations.singleTapLongPress = true;
    profile.adaptations.noSpeechRequired = true;
  }

  if (profile.interactionNeeds.needsSimpleInterface) {
    profile.adaptations.minimalUI = true;
    profile.adaptations.oneTaskPerScreen = true;
    profile.adaptations.noNestedMenus = true;
    profile.adaptations.largeButtons = true;
    profile.adaptations.clearSpacing = true;
    profile.adaptations.noTechnicalText = true;
    profile.adaptations.visualClutterRemoved = true;
  }

  if (profile.interactionNeeds.comfortableWithTouch) {
    profile.adaptations.touchPriority = true;
    profile.adaptations.largeTouchTargets = true;
    profile.adaptations.swipeNavigation = true;
    profile.adaptations.reducedConfirmations = true;
    profile.adaptations.touchOverVoice = true;
  }

  // Support preferences adaptations
  if (profile.supportPreferences.voiceGuidance && !profile.adaptations.noAudio) {
    profile.adaptations.voiceGuidance = true;
    profile.adaptations.spokenPrompts = true;
    profile.adaptations.spokenConfirmations = true;
    profile.adaptations.gentleLanguage = true;
    profile.adaptations.humanLikeLanguage = true;
  }

  if (profile.supportPreferences.visualConfirmations) {
    profile.adaptations.visualConfirmations = true;
    profile.adaptations.largeClearMessages = true;
    profile.adaptations.iconsAndText = true;
    profile.adaptations.colorCodedConfirmations = true;
    profile.adaptations.essentialForLimitedSenses = true;
  }

  if (profile.supportPreferences.simplifiedInterface) {
    profile.adaptations.simplifiedInterface = true;
    profile.adaptations.overrideComplexLayouts = true;
    profile.adaptations.minimalNavigation = true;
    profile.adaptations.reducedOptions = true;
    profile.adaptations.calmDesign = true;
    profile.adaptations.distractionFree = true;
    profile.adaptations.sessionPersistent = true;
    profile.adaptations.adaptiveOrdering = true;
    profile.adaptations.guidanceReduction = true;
    profile.adaptations.adaptiveNotIntrusive = true;
  }

  if (profile.supportPreferences.personalizedLearning) {
    profile.adaptations.personalizedLearning = true;
    profile.adaptations.silentLearning = true;
    profile.adaptations.frequentlyUsedActions = true;
    profile.adaptations.responseTimeLearning = true;
    profile.adaptations.preferredInputMethod = true;
    profile.adaptations.adaptiveOrdering = true;
    profile.adaptations.guidanceReduction = true;
    profile.adaptations.adaptiveNotIntrusive = true;
  }

  return profile;
}

// Track user actions for learning
function trackUserAction(userId, action, success, command, device) {
  if (!userLearningProfiles.has(userId)) {
    userLearningProfiles.set(userId, {
      successfulActions: [],
      failedActions: [],
      commonPhrases: new Map(),
      devicePreferences: new Map(),
      totalActions: 0,
      successRate: 0,
      lastUpdated: new Date()
    });
  }

  const profile = userLearningProfiles.get(userId);
  profile.totalActions++;

  if (success) {
    profile.successfulActions.push({
      action,
      command,
      device,
      timestamp: new Date()
    });

    // Track common phrases
    const phrase = command.toLowerCase();
    profile.commonPhrases.set(phrase, (profile.commonPhrases.get(phrase) || 0) + 1);

    // Track device preferences
    if (device) {
      profile.devicePreferences.set(device, (profile.devicePreferences.get(device) || 0) + 1);
    }
  } else {
    profile.failedActions.push({
      action,
      command,
      device,
      timestamp: new Date()
    });
  }

  // Calculate success rate
  profile.successRate = (profile.successfulActions.length / profile.totalActions) * 100;
  profile.lastUpdated = new Date();

  return profile;
}

// Get personalized suggestions for user
function getPersonalizedSuggestions(userId) {
  const profile = userLearningProfiles.get(userId);
  if (!profile) return [];

  const suggestions = [];

  // Suggest most common successful phrases
  const sortedPhrases = Array.from(profile.commonPhrases.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);

  sortedPhrases.forEach(([phrase, count]) => {
    suggestions.push({
      type: 'phrase',
      text: phrase,
      usage: count,
      confidence: Math.min(count / 10, 1) // Confidence based on usage
    });
  });

  // Suggest preferred devices
  const sortedDevices = Array.from(profile.devicePreferences.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3);

  sortedDevices.forEach(([device, count]) => {
    suggestions.push({
      type: 'device',
      text: device,
      usage: count,
      confidence: Math.min(count / 5, 1)
    });
  });

  return suggestions;
}

// Get learning analytics for guardian
function getLearningAnalytics(userId) {
  const profile = userLearningProfiles.get(userId);
  if (!profile) return null;

  return {
    totalActions: profile.totalActions,
    successRate: profile.successRate,
    mostUsedPhrases: Array.from(profile.commonPhrases.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10),
    preferredDevices: Array.from(profile.devicePreferences.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5),
    recentActions: profile.successfulActions.slice(-10),
    improvementTrend: calculateImprovementTrend(profile)
  };
}

function calculateImprovementTrend(profile) {
  const recent = profile.successfulActions.slice(-20);
  const older = profile.successfulActions.slice(-40, -20);

  if (recent.length === 0 || older.length === 0) return 'insufficient_data';

  const recentSuccess = recent.length / 20;
  const olderSuccess = older.length / 20;

  if (recentSuccess > olderSuccess + 0.1) return 'improving';
  if (recentSuccess < olderSuccess - 0.1) return 'declining';
  return 'stable';
}

// Learning Analytics API
app.get('/api/users/:userId/learning-analytics', (req, res) => {
  const { userId } = req.params;

  try {
    const analytics = getLearningAnalytics(userId);
    if (!analytics) {
      return res.json({
        success: true,
        analytics: {
          totalActions: 0,
          successRate: 0,
          mostUsedPhrases: [],
          preferredDevices: [],
          recentActions: [],
          improvementTrend: 'insufficient_data'
        }
      });
    }

    res.json({
      success: true,
      analytics
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/track-action', (req, res) => {
  const { userId, action, success, command, device } = req.body;

  try {
    const profile = trackUserAction(userId, action, success, command, device);
    res.json({
      success: true,
      profile: {
        totalActions: profile.totalActions,
        successRate: profile.successRate
      }
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/:userId/suggestions', (req, res) => {
  const { userId } = req.params;

  try {
    const suggestions = getPersonalizedSuggestions(userId);
    res.json({
      success: true,
      suggestions
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Command Interpretation
function interpretCommand(userId, rawInput, inputType, callback) {
  const commandId = uuidv4();

  // Add to pipeline
  db.run(
    'INSERT INTO command_pipeline (id, user_id, raw_input, input_type) VALUES (?, ?, ?, ?)',
    [commandId, userId, rawInput, inputType]
  );

  let intent = null;
  let confidence = 0.0;
  let matched = false;

  // Level 1: Guardian Command Mapping
  db.all(
    'SELECT * FROM command_mappings WHERE user_id = ? ORDER BY priority DESC',
    [userId],
    (err, mappings) => {
      if (err) return callback(err);

      for (const mapping of mappings) {
        if (rawInput.toLowerCase().includes(mapping.custom_phrase.toLowerCase())) {
          intent = mapping.intent;
          confidence = 1.0;
          matched = true;
          break;
        }
      }

      if (!matched) {
        // Level 2: User History Patterns
        db.get(
          'SELECT * FROM user_behavior_patterns WHERE user_id = ? AND phrase LIKE ? ORDER BY frequency DESC LIMIT 1',
          [userId, `%${rawInput.toLowerCase()}%`],
          (err, pattern) => {
            if (err) return callback(err);

            if (pattern) {
              intent = pattern.suggested_intent;
              confidence = 0.8;
              matched = true;
            }

            if (!matched) {
              // Level 3: Rule-Based Logic
              if (rawInput.toLowerCase().includes('light')) {
                intent = rawInput.toLowerCase().includes('on') ? 'LIGHT_ON' : 'LIGHT_OFF';
                confidence = 0.7;
                matched = true;
              } else if (rawInput.toLowerCase().includes('fan')) {
                intent = rawInput.toLowerCase().includes('on') ? 'FAN_ON' : 'FAN_OFF';
                confidence = 0.7;
                matched = true;
              } else if (rawInput.toLowerCase().includes('door')) {
                intent = rawInput.toLowerCase().includes('open') ? 'DOOR_OPEN' : 'DOOR_CLOSE';
                confidence = 0.7;
                matched = true;
              } else if (rawInput.toLowerCase().includes('bell')) {
                intent = rawInput.toLowerCase().includes('ring') ? 'BELL_RING' : 'BELL_STOP';
                confidence = 0.7;
                matched = true;
              } else if (rawInput.toLowerCase().includes('help') || rawInput.toLowerCase().includes('emergency')) {
                intent = 'EMERGENCY';
                confidence = 1.0;
                matched = true;
              }
            }

            // Update pipeline with results
            db.run(
              'UPDATE command_pipeline SET intent = ?, confidence_score = ?, processed = ? WHERE id = ?',
              [intent, confidence, matched, commandId]
            );

            // Update behavior patterns if matched
            if (matched && intent !== 'EMERGENCY') {
              db.run(
                'INSERT OR REPLACE INTO user_behavior_patterns (id, user_id, phrase, frequency, last_used, suggested_intent) VALUES ((SELECT id FROM user_behavior_patterns WHERE user_id = ? AND phrase = ?), ?, ?, ?, ?, ?)',
                [userId, rawInput.toLowerCase(), userId, rawInput.toLowerCase(),
                  db.run('SELECT COALESCE(frequency, 0) + 1 FROM user_behavior_patterns WHERE user_id = ? AND phrase = ?', [userId, rawInput.toLowerCase()]),
                  new Date().toISOString(), intent]
              );
            }

            callback(null, { intent, confidence, matched, commandId });
          }
        );
      } else {
        // Update pipeline with guardian mapping results
        db.run(
          'UPDATE command_pipeline SET intent = ?, confidence_score = ?, processed = ? WHERE id = ?',
          [intent, confidence, matched, commandId]
        );
        callback(null, { intent, confidence, matched, commandId });
      }
    }
  );
}

// Execute Command
function executeCommand(userId, intent, source, callback) {
  if (!intent) {
    return callback(new Error('No intent to execute'));
  }

  if (intent === 'EMERGENCY') {
    // Emergency flow
    const emergencyId = uuidv4();
    db.run(
      'INSERT INTO emergency_events (id, user_id, trigger_type, trigger_source) VALUES (?, ?, ?, ?)',
      [emergencyId, userId, 'command', source]
    );

    // Turn on all devices
    db.run(
      'UPDATE device_states SET current_state = ?, last_changed_time = ?, last_trigger_source = ? WHERE user_id = ?',
      ['on', new Date().toISOString(), 'emergency', userId]
    );

    return callback(null, { success: true, emergency: true });
  }

  // Parse device intent
  const deviceMatch = intent.match(/^(LIGHT|FAN|DOOR|BELL)_(ON|OFF|OPEN|CLOSE|RING|STOP)$/);
  if (!deviceMatch) {
    return callback(new Error('Invalid intent format'));
  }

  const [, deviceType, action] = deviceMatch;
  const deviceState = (action === 'ON' || action === 'OPEN' || action === 'RING') ? 'on' : 'off';

  // Update device state
  db.run(
    'UPDATE device_states SET current_state = ?, last_changed_time = ?, last_trigger_source = ? WHERE user_id = ? AND device_type = ?',
    [deviceState, new Date().toISOString(), source, userId, deviceType.toLowerCase()],
    function (err) {
      if (err) return callback(err);

      // Update usage analytics
      const today = new Date().toISOString().split('T')[0];
      db.run(
        'UPDATE usage_analytics SET total_commands = total_commands + 1, successful_commands = successful_commands + 1 WHERE user_id = ? AND date = ?',
        [userId, today]
      );

      // SERIAL COMMUNICATION to ARDUINO
      if (deviceType.toUpperCase() === 'LIGHT' && arduinoPort && arduinoPort.isOpen) {
        const serialCmd = deviceState === 'on' ? 'LIGHT_ON' : 'LIGHT_OFF';
        console.log(`Sending to Arduino: ${serialCmd}`);
        arduinoPort.write(serialCmd + '\n', (err) => {
          if (err) console.error('Serial Write Error:', err.message);
        });
      }

      callback(null, { success: true, device: deviceType.toLowerCase(), state: deviceState });
    }
  );
}

// Get Safe Default State Announcement
function getSafeDefaultStateAnnouncement(userId, callback) {
  db.all(
    'SELECT device_type, current_state FROM device_states WHERE user_id = ?',
    [userId],
    (err, devices) => {
      if (err) return callback(err);

      const announcements = devices.map(device => {
        const stateText = device.current_state === 'on' ? 'is on' : 'is off';
        return `${device.device_type} ${stateText}`;
      });

      callback(null, announcements.join('. '));
    }
  );
}

// Check and Update Confidence Mode
function updateConfidenceMode(userId, success, callback) {
  db.get(
    'SELECT * FROM confidence_mode_tracking WHERE user_id = ?',
    [userId],
    (err, confidence) => {
      if (err) return callback(err);

      let newFailures = confidence.consecutive_failures;
      let isActive = confidence.is_active;

      if (!success) {
        newFailures++;
        if (newFailures >= 3) {
          isActive = true;
        }
      } else {
        newFailures = 0;
        isActive = false;
      }

      db.run(
        'UPDATE confidence_mode_tracking SET consecutive_failures = ?, is_active = ?, activated_at = ? WHERE user_id = ?',
        [newFailures, isActive, isActive ? new Date().toISOString() : null, userId]
      );

      callback(null, { confidenceMode: isActive, failures: newFailures });
    }
  );
}

// User routes
app.post('/api/users', async (req, res) => {
  try {
    const { name, email } = req.body;
    const userId = uuidv4();
    const careLinkId = 'CARE_' + Date.now().toString(36).toUpperCase();
    const qrReference = 'QR_' + Date.now().toString(36).toUpperCase();

    db.run(
      'INSERT INTO users (id, name, email, care_link_id, qr_reference) VALUES (?, ?, ?, ?, ?)',
      [userId, name, email, careLinkId, qrReference],
      function (err) {
        if (err) {
          console.error('Error creating user:', err.message);
          return res.status(500).json({ error: 'Failed to create user' });
        }

        // Initialize device states for new user
        const devices = ['light', 'fan', 'door', 'bell'];
        devices.forEach(device => {
          const deviceId = uuidv4();
          db.run(
            'INSERT INTO device_states (id, user_id, device_id, device_type, current_state, last_trigger_source) VALUES (?, ?, ?, ?, ?, ?)',
            [deviceId, userId, device, device, 'off', 'system']
          );
        });

        // Initialize confidence mode tracking
        const confidenceId = uuidv4();
        db.run(
          'INSERT INTO confidence_mode_tracking (id, user_id) VALUES (?, ?)',
          [confidenceId, userId]
        );

        // Initialize usage analytics for today
        const analyticsId = uuidv4();
        db.run(
          'INSERT INTO usage_analytics (id, user_id, date) VALUES (?, ?, ?)',
          [analyticsId, userId, new Date().toISOString().split('T')[0]]
        );

        res.json({
          id: userId,
          name,
          email,
          careLinkId,
          qrReference,
          defaultProfile: 'neutral',
          message: 'User created successfully'
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/users/care-link/:careLinkId', (req, res) => {
  const { careLinkId } = req.params;

  db.get(
    'SELECT * FROM users WHERE care_link_id = ?',
    [careLinkId],
    (err, user) => {
      if (err) {
        console.error('Error fetching user by care link:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      if (!user) {
        return res.status(404).json({ error: 'Care link not found' });
      }

      res.json(user);
    }
  );
});

// Enhanced Guardian routes
app.post('/api/guardians', async (req, res) => {
  try {
    const { email, isPrimary = false } = req.body;
    const guardianId = uuidv4();

    db.run(
      'INSERT INTO guardians (id, email, is_primary) VALUES (?, ?, ?)',
      [guardianId, email, isPrimary],
      function (err) {
        if (err) {
          console.error('Error creating guardian:', err.message);
          return res.status(500).json({ error: 'Failed to create guardian' });
        }

        res.json({
          id: guardianId,
          email,
          isPrimary,
          message: 'Guardian created successfully'
        });
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

// Enhanced Connection routes
app.post('/api/connections', async (req, res) => {
  try {
    const { careLinkId, guardianId } = req.body;
    const connectionId = uuidv4();

    // First get the user by care link ID
    db.get(
      'SELECT id FROM users WHERE care_link_id = ?',
      [careLinkId],
      (err, user) => {
        if (err) {
          console.error('Error finding user:', err.message);
          return res.status(500).json({ error: 'Database error' });
        }

        if (!user) {
          return res.status(404).json({ error: 'User not found with this care link' });
        }

        // Create enhanced connection
        db.run(
          'INSERT INTO user_guardian_links (id, user_id, guardian_id, permissions, is_active) VALUES (?, ?, ?, ?, ?)',
          [connectionId, user.id, guardianId, 'read_write', true],
          function (err) {
            if (err) {
              console.error('Error creating connection:', err.message);
              return res.status(500).json({ error: 'Failed to create connection' });
            }

            res.json({
              id: connectionId,
              userId: user.id,
              guardianId,
              message: 'Connection established successfully'
            });
          }
        );
      }
    );
  } catch (error) {
    res.status(500).json({ error: 'Server error' });
  }
});

app.get('/api/guardians/:guardianId/users', (req, res) => {
  const { guardianId } = req.params;

  db.all(
    `SELECT u.* FROM users u
     INNER JOIN user_guardian_links l ON u.id = l.user_id
     WHERE l.guardian_id = ? AND l.is_active = ?`,
    [guardianId, true],
    (err, users) => {
      if (err) {
        console.error('Error fetching connected users:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(users);
    }
  );
});

// Interaction Needs Configuration
app.post('/api/users/:userId/interaction-needs', (req, res) => {
  const { userId } = req.params;
  const { guardianId, visionSupport, hearingSupport, speechSupport, cognitiveSupport, touchPreference } = req.body;
  const needsId = uuidv4();

  db.run(
    `INSERT INTO interaction_needs 
     (id, user_id, guardian_id, vision_support, hearing_support, speech_support, cognitive_support, touch_preference, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [needsId, userId, guardianId, visionSupport, hearingSupport, speechSupport, cognitiveSupport, touchPreference, new Date().toISOString()],
    function (err) {
      if (err) {
        console.error('Error saving interaction needs:', err.message);
        return res.status(500).json({ error: 'Failed to save interaction needs' });
      }

      // Recompute active interaction profile
      computeActiveInteractionProfile(userId, (err, profile) => {
        if (err) {
          console.error('Error computing profile:', err.message);
        }
      });

      res.json({
        id: needsId,
        message: 'Interaction needs saved successfully'
      });
    }
  );
});

// Get Active Interaction Profile
app.get('/api/users/:userId/active-profile', (req, res) => {
  const { userId } = req.params;

  computeActiveInteractionProfile(userId, (err, profile) => {
    if (err) {
      console.error('Error computing profile:', err.message);
      return res.status(500).json({ error: 'Failed to compute profile' });
    }

    res.json(profile);
  });
});

// Command Ingestion Pipeline
app.post('/api/users/:userId/commands', (req, res) => {
  const { userId } = req.params;
  const { rawInput, inputType } = req.body;

  interpretCommand(userId, rawInput, inputType, (err, result) => {
    if (err) {
      console.error('Error interpreting command:', err.message);
      return res.status(500).json({ error: 'Failed to interpret command' });
    }

    if (result.matched && result.intent) {
      executeCommand(userId, result.intent, inputType, (err, executionResult) => {
        if (err) {
          console.error('Error executing command:', err.message);
          return res.status(500).json({ error: 'Failed to execute command' });
        }

        // Update confidence mode
        updateConfidenceMode(userId, true, (err, confidenceResult) => {
          if (err) {
            console.error('Error updating confidence mode:', err.message);
          }
        });

        res.json({
          success: true,
          intent: result.intent,
          confidence: result.confidence,
          execution: executionResult,
          confidenceMode: confidenceResult?.confidenceMode || false
        });
      });
    } else {
      // Update confidence mode for failure
      updateConfidenceMode(userId, false, (err, confidenceResult) => {
        if (err) {
          console.error('Error updating confidence mode:', err.message);
        }
      });

      res.json({
        success: false,
        intent: 'UNKNOWN',
        confidence: 0.0,
        confidenceMode: confidenceResult?.confidenceMode || false,
        message: 'Command not recognized'
      });
    }
  });
});

// API Routes for Interaction Needs and Support Preferences
app.post('/api/interaction-needs', (req, res) => {
  const { userId, needs } = req.body;

  try {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO interaction_needs (user_id, needs, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `);

    stmt.run(userId, JSON.stringify(needs));

    // Compute and apply adaptations
    const profile = computeActiveInteractionProfile(userId);
    applyRealTimeAdaptations(userId, profile);

    res.json({
      success: true,
      message: 'Interaction needs updated successfully',
      profile: profile
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/support-preferences', (req, res) => {
  const { userId, preferences } = req.body;

  try {
    const stmt = db.prepare(`
      INSERT OR REPLACE INTO support_preferences (user_id, preferences, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `);

    stmt.run(userId, JSON.stringify(preferences));

    // Compute and apply adaptations
    const profile = computeActiveInteractionProfile(userId);
    applyRealTimeAdaptations(userId, profile);

    res.json({
      success: true,
      message: 'Support preferences updated successfully',
      profile: profile
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/active-profile/:userId', (req, res) => {
  const { userId } = req.params;

  try {
    const profile = computeActiveInteractionProfile(userId);
    if (!profile) {
      return res.status(404).json({ error: 'Profile not found' });
    }

    res.json(profile);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/guardian-update-preferences', async (req, res) => {
  const { guardianId, userId, interactionNeeds, supportPreferences } = req.body;

  // Ensure guardian and user exist (Lazy Creation for Demo Robustness)
  const ensureEntitiesExist = () => {
    return new Promise((resolve, reject) => {
      // Check if guardian exists
      db.get('SELECT id FROM guardians WHERE id = ?', [guardianId], (err, guardian) => {
        if (err) return reject(err);

        const ensureUser = () => {
          db.get('SELECT id FROM users WHERE id = ?', [userId], (err, user) => {
            if (err) return reject(err);
            if (!user) {
              // Create dummy user if missing
              const name = 'Demo User';
              const email = `demo_${userId}@example.com`;
              const careLinkId = 'CARE_' + userId.substring(0, 5).toUpperCase();
              db.run(
                'INSERT INTO users (id, name, email, care_link_id, default_profile) VALUES (?, ?, ?, ?, ?)',
                [userId, name, email, careLinkId, 'neutral'],
                (err) => {
                  if (err) console.log('User creation warning:', err.message); // Ignore unique constraint errors on race conditions
                  resolve();
                }
              );
            } else {
              resolve();
            }
          });
        };

        if (!guardian) {
          // Create dummy guardian if missing
          const email = `guardian_${guardianId}@example.com`;
          db.run(
            'INSERT INTO guardians (id, email, is_primary) VALUES (?, ?, ?)',
            [guardianId, email, true],
            (err) => {
              if (err) console.log('Guardian creation warning:', err.message);
              ensureUser();
            }
          );
        } else {
          ensureUser();
        }
      });
    });
  };

  try {
    // Wait for entity checks before proceeding
    await ensureEntitiesExist();

    // Transaction-like update (SQLite serializes automatically)

    // Update interaction needs if provided
    if (interactionNeeds) {
      // Clean up old entries for this user/guardian pair
      db.run('DELETE FROM interaction_needs_v2 WHERE user_id = ? AND guardian_id = ?', [userId, guardianId]);

      // Insert new comprehensive entry
      const stmt = db.prepare(`
        INSERT INTO interaction_needs_v2 
        (id, user_id, guardian_id, vision_support, hearing_support, speech_support, cognitive_support, touch_preference, needs, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);

      stmt.run(
        uuidv4(),
        userId,
        guardianId,
        interactionNeeds.cannotSeeClearly || false,
        interactionNeeds.cannotHearClearly || false,
        interactionNeeds.difficultySpeaking || false,
        interactionNeeds.needsSimpleInterface || false,
        interactionNeeds.comfortableWithTouch || false,
        JSON.stringify(interactionNeeds)
      );
    }

    // Update support preferences if provided
    if (supportPreferences) {
      // Clean up old entries
      db.run('DELETE FROM support_preferences_v2 WHERE user_id = ? AND guardian_id = ?', [userId, guardianId]);

      const stmt = db.prepare(`
        INSERT INTO support_preferences_v2 
        (id, user_id, guardian_id, voice_guidance, visual_confirmations, simplified_interface, personalized_learning, preferences, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
        `);

      stmt.run(
        uuidv4(),
        userId,
        guardianId,
        supportPreferences.voiceGuidance || false,
        supportPreferences.visualConfirmations || false,
        supportPreferences.simplifiedInterface || false,
        supportPreferences.personalizedLearning || false,
        JSON.stringify(supportPreferences)
      );
    }

    // Compute and apply real-time adaptations
    const profile = computeActiveInteractionProfile(userId);
    applyRealTimeAdaptations(userId, profile);

    // Log guardian action
    const logStmt = db.prepare(`
      INSERT INTO guardian_actions (guardian_id, user_id, action_type, details, timestamp)
      VALUES (?, ?, 'preferences_update', ?, CURRENT_TIMESTAMP)
    `);
    logStmt.run(guardianId, userId, JSON.stringify({ interactionNeeds, supportPreferences }));

    res.json({
      success: true,
      message: 'Guardian preferences updated and synced to user',
      profile: profile,
      visionSupport: interactionNeeds?.cannotSeeClearly || false,
      hearingSupport: interactionNeeds?.cannotHearClearly || false,
      speechSupport: interactionNeeds?.difficultySpeaking || false,
      cognitiveSupport: interactionNeeds?.needsSimpleInterface || false,
      touchPreference: interactionNeeds?.comfortableWithTouch || false
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get Safe Default State Announcement
app.get('/api/users/:userId/state-announcement', (req, res) => {
  const { userId } = req.params;

  getSafeDefaultStateAnnouncement(userId, (err, announcement) => {
    if (err) {
      console.error('Error getting state announcement:', err.message);
      return res.status(500).json({ error: 'Failed to get state announcement' });
    }

    res.json({ announcement });
  });
});

// Enhanced Device State Management
app.get('/api/users/:userId/devices', (req, res) => {
  const { userId } = req.params;

  db.all(
    'SELECT * FROM device_states WHERE user_id = ?',
    [userId],
    (err, devices) => {
      if (err) {
        console.error('Error fetching device states:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(devices);
    }
  );
});

// Guardian Command Mappings
app.post('/api/users/:userId/command-mappings', (req, res) => {
  const { userId } = req.params;
  const { guardianId, customPhrase, intent, priority = 1 } = req.body;
  const mappingId = uuidv4();

  db.run(
    'INSERT INTO command_mappings (id, user_id, guardian_id, custom_phrase, intent, priority) VALUES (?, ?, ?, ?, ?, ?)',
    [mappingId, userId, guardianId, customPhrase, intent, priority],
    function (err) {
      if (err) {
        console.error('Error saving command mapping:', err.message);
        return res.status(500).json({ error: 'Failed to save command mapping' });
      }

      res.json({
        id: mappingId,
        message: 'Command mapping saved successfully'
      });
    }
  );
});

app.get('/api/users/:userId/command-mappings', (req, res) => {
  const { userId } = req.params;

  db.all(
    'SELECT * FROM command_mappings WHERE user_id = ? ORDER BY priority DESC',
    [userId],
    (err, mappings) => {
      if (err) {
        console.error('Error fetching command mappings:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(mappings);
    }
  );
});

// Emergency Events
app.get('/api/users/:userId/emergency-events', (req, res) => {
  const { userId } = req.params;

  db.all(
    'SELECT * FROM emergency_events WHERE user_id = ? ORDER BY created_at DESC LIMIT 10',
    [userId],
    (err, events) => {
      if (err) {
        console.error('Error fetching emergency events:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(events);
    }
  );
});

// Usage Analytics (Privacy-Safe)
app.get('/api/users/:userId/analytics', (req, res) => {
  const { userId } = req.params;

  db.all(
    'SELECT * FROM usage_analytics_v2 WHERE user_id = ? ORDER BY date DESC LIMIT 30',
    [userId],
    (err, analytics) => {
      if (err) {
        // Fallback or empty if table doesn't exist yet
        console.error('Error fetching analytics:', err.message);
        return res.json({ analytics: [] });
      }

      // Compute patterns
      let patterns = null;
      if (analytics && analytics.length > 0) {
        patterns = {
          preferredInputMode: 'voice', // Would be computed from actual data
          timeOfDayUsage: '6PM-9PM',    // Would be computed from actual data
          frequentFailures: ['switch on', 'make it bright'], // Would be computed from actual data
          emergencyFrequency: analytics.reduce((sum, day) => sum + day.emergency_count, 0)
        };
      }

      res.json({
        analytics,
        patterns,
        privacyNote: 'Only patterns are shown, not raw data. No audio is stored.'
      });
    }
  );
});

// Command Pipeline History
app.get('/api/users/:userId/command-history', (req, res) => {
  const { userId } = req.params;
  const limit = parseInt(req.query.limit) || 50;

  db.all(
    'SELECT * FROM command_pipeline WHERE user_id = ? ORDER BY timestamp DESC LIMIT ?',
    [userId, limit],
    (err, commands) => {
      if (err) {
        console.error('Error fetching command history:', err.message);
        return res.status(500).json({ error: 'Database error' });
      }

      res.json(commands);
    }
  );
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Something went wrong!' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  console.log(`API endpoint: http://localhost:${PORT}/api/health`);
});

// Update Device State
app.post('/api/users/:userId/device-state', (req, res) => {
  const { userId } = req.params;
  const { deviceId, deviceType, state, triggerSource } = req.body;

  const id = `${userId}_${deviceType}`; // Simple ID strategy

  db.run(`
    INSERT INTO device_states (id, user_id, device_id, device_type, current_state, last_trigger_source, last_changed_time)
    VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
    ON CONFLICT(id) DO UPDATE SET
      current_state = excluded.current_state,
      last_trigger_source = excluded.last_trigger_source,
      last_changed_time = CURRENT_TIMESTAMP
  `, [
    id,
    userId,
    deviceId || deviceType,
    deviceType,
    state,
    triggerSource || 'manual'
  ], function (err) {
    if (err) {
      console.error('Error updating device state:', err);
      return res.status(500).json({ error: 'Database error' });
    }
    res.json({ success: true, message: 'Device state updated' });
  });
});

// Track Action / Command
// Track Action / Command
app.post('/api/track-action', (req, res) => {
  const { userId, action, success, command, device } = req.body;
  const today = new Date().toISOString().split('T')[0];
  const analyticsId = `${userId}_${today}`;

  // 1. Insert into command pipeline
  db.run(`
     INSERT INTO command_pipeline (id, user_id, raw_input, input_type, intent, processed, confidence_score, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
   `, [
    uuidv4(),
    userId,
    command,
    'voice',
    `TOGGLE_${device ? device.toUpperCase() : 'UNKNOWN'}`,
    true,
    success ? 1.0 : 0.0
  ], (err) => {
    if (err) {
      console.error('Track action error:', err);
      // Continue anyway to update analytics
    }

    // 2. Update Daily Analytics
    db.get('SELECT * FROM usage_analytics_v2 WHERE id = ?', [analyticsId], (err, row) => {
      if (err) return console.error(err);

      if (row) {
        // Update existing
        db.run(`
          UPDATE usage_analytics_v2 
          SET total_commands = total_commands + 1,
              successful_commands = successful_commands + ?,
              failed_commands = failed_commands + ?,
              emergency_count = emergency_count + ?
          WHERE id = ?
        `, [
          success ? 1 : 0,
          success ? 0 : 1,
          action === 'EMERGENCY' ? 1 : 0,
          analyticsId
        ]);
      } else {
        // Create new
        db.run(`
          INSERT INTO usage_analytics_v2 (id, user_id, date, total_commands, successful_commands, failed_commands, emergency_count)
          VALUES (?, ?, ?, 1, ?, ?, ?)
        `, [
          analyticsId,
          userId,
          today,
          success ? 1 : 0,
          success ? 0 : 1,
          action === 'EMERGENCY' ? 1 : 0
        ]);
      }
    });

    res.json({ success: true });
  });
});

// ============================================
// SMART HOME LIGHT CONTROLLER ENDPOINTS
// ============================================

// Utility function to normalize light commands
function normalizeLightCommand(input) {
  const lowerInput = input.toLowerCase().trim();

  // Phrases that map to LIGHT_ON
  const onPhrases = [
    'light on',
    'turn on the light',
    'turn on light',
    'turn the light on',
    'switch on the light',
    'switch on light',
    'on',
    'light_on'
  ];

  // Phrases that map to LIGHT_OFF
  const offPhrases = [
    'light off',
    'turn off the light',
    'turn off light',
    'turn the light off',
    'switch off the light',
    'switch off light',
    'off',
    'light_off'
  ];

  if (onPhrases.some(phrase => lowerInput.includes(phrase))) {
    return 'LIGHT_ON';
  }

  if (offPhrases.some(phrase => lowerInput.includes(phrase))) {
    return 'LIGHT_OFF';
  }

  return null;
}

// Send command to Arduino
function sendToArduino(command) {
  return new Promise((resolve, reject) => {
    if (!arduinoPort || !arduinoPort.isOpen) {
      return reject(new Error('Arduino port not connected'));
    }

    const fullCommand = command + '\n';
    console.log(`[Arduino] Sending: ${fullCommand.trim()}`);

    arduinoPort.write(fullCommand, (err) => {
      if (err) {
        console.error(`[Arduino] Write error: ${err.message}`);
        reject(err);
      } else {
        resolve({ sent: fullCommand.trim(), timestamp: new Date() });
      }
    });
  });
}

// Get current light status
app.get('/api/light/status', (req, res) => {
  res.json({
    connected: arduinoPort && arduinoPort.isOpen,
    port: arduinoPort?.path || 'Not connected',
    baudRate: 9600,
    timestamp: new Date()
  });
});

// Send light command (button click / manual control)
app.post('/api/light/command', async (req, res) => {
  try {
    const { command, source = 'manual' } = req.body;

    if (!command) {
      return res.status(400).json({ error: 'Command is required' });
    }

    // Validate command format
    if (!['LIGHT_ON', 'LIGHT_OFF'].includes(command)) {
      return res.status(400).json({ error: 'Invalid command. Must be LIGHT_ON or LIGHT_OFF' });
    }

    // Send to Arduino
    const result = await sendToArduino(command);

    res.json({
      success: true,
      command: command,
      source: source,
      result: result,
      message: `Light command ${command} sent successfully`
    });
  } catch (error) {
    console.error('Light command error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Speech-to-light command
app.post('/api/light/speech', async (req, res) => {
  try {
    const { speechText } = req.body;

    if (!speechText) {
      return res.status(400).json({ error: 'Speech text is required' });
    }

    // Normalize speech input to command
    const command = normalizeLightCommand(speechText);

    if (!command) {
      return res.status(400).json({
        error: 'Speech not recognized',
        input: speechText,
        suggestion: 'Try saying "light on" or "light off"'
      });
    }

    // Send to Arduino
    const result = await sendToArduino(command);

    res.json({
      success: true,
      speechInput: speechText,
      normalizedCommand: command,
      result: result,
      message: `Speech command processed: ${command}`
    });
  } catch (error) {
    console.error('Speech command error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Text-to-light command
app.post('/api/light/text', async (req, res) => {
  try {
    const { textInput } = req.body;

    if (!textInput) {
      return res.status(400).json({ error: 'Text input is required' });
    }

    // Normalize text input to command
    const command = normalizeLightCommand(textInput);

    if (!command) {
      return res.status(400).json({
        error: 'Text not recognized',
        input: textInput,
        suggestion: 'Try typing "light on" or "light off"'
      });
    }

    // Send to Arduino
    const result = await sendToArduino(command);

    res.json({
      success: true,
      textInput: textInput,
      normalizedCommand: command,
      result: result,
      message: `Text command processed: ${command}`
    });
  } catch (error) {
    console.error('Text command error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Get Arduino port info
app.get('/api/light/info', async (req, res) => {
  try {
    const ports = await SerialPort.list();
    const arduinoPorts = ports.filter(p =>
      (p.manufacturer && p.manufacturer.includes('Arduino')) ||
      p.path.includes('USB') ||
      p.path.includes('COM')
    );

    res.json({
      current: {
        connected: arduinoPort && arduinoPort.isOpen,
        port: arduinoPort?.path || 'Not connected',
        baudRate: 9600
      },
      availablePorts: arduinoPorts.map(p => ({
        path: p.path,
        manufacturer: p.manufacturer || 'Unknown',
        serialNumber: p.serialNumber || 'N/A'
      })),
      timestamp: new Date()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = app;
