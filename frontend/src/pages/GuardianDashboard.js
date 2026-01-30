import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Users, Settings, Activity, Plus, LogOut, Edit2, Trash2, Save, X, User, VolumeX, Lightbulb, MicOff } from 'lucide-react';

const GuardianDashboard = () => {
  const navigate = useNavigate();
  const [commandHistory, setCommandHistory] = useState([]);
  const [deviceStatus, setDeviceStatus] = useState({});
  const [analyticsData, setAnalyticsData] = useState(null); // State for analytics
  const [commandMappings, setCommandMappings] = useState([]);
  const [isEditingMappings, setIsEditingMappings] = useState(false);
  const [newMapping, setNewMapping] = useState({ phrase: '', intent: '' });
  const [editingMapping, setEditingMapping] = useState(null);
  const [triggerWords, setTriggerWords] = useState({
    primary: 'Hello Assist',
    secondary: ['Help', 'Emergency', 'Guide']
  });
  const [showTriggerSettings, setShowTriggerSettings] = useState(false);
  const [newTriggerWord, setNewTriggerWord] = useState('');
  const [feedback, setFeedback] = useState({ type: '', message: '' });
  const [showConfigModal, setShowConfigModal] = useState(false);
  const [configData, setConfigData] = useState({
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
    }
  });

  // Initial load handled by fetchDashboardData useEffect below

  const fetchDashboardData = () => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const guardian = JSON.parse(localStorage.getItem('guardian') || '{}');
    const userId = user.id || guardian.id || 'user_001';

    // Fetch device status
    fetch(`/api/users/${userId}/devices`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const newStatus = {};
          data.forEach(d => {
            const lastUpdated = new Date(d.updated_at);
            const now = new Date();
            const diffMs = now - lastUpdated;
            let timeAgo = 'Just now';

            if (diffMs > 60000) timeAgo = `${Math.floor(diffMs / 60000)} mins ago`;
            if (diffMs > 3600000) timeAgo = `${Math.floor(diffMs / 3600000)} hours ago`;

            newStatus[d.device_type] = {
              status: d.current_state,
              lastChanged: timeAgo
            };
          });
          setDeviceStatus(prev => ({ ...prev, ...newStatus }));
        }
      })
      .catch(err => console.error('Error fetching devices:', err));

    // Fetch analytics
    fetch(`/api/users/${userId}/analytics`)
      .then(res => res.json())
      .then(data => {
        setAnalyticsData(data.patterns || null);
      })
      .catch(err => console.error('Error fetching analytics:', err));

    // Fetch command history
    fetch(`/api/users/${userId}/command-history?limit=5`)
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          const history = data.map(cmd => ({
            command: cmd.raw_input,
            intent: cmd.intent,
            matched: cmd.confidence_score >= 1.0,
            timestamp: new Date(cmd.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }));
          setCommandHistory(history);
        }
      })
      .catch(err => console.error('Error fetching history:', err));
  };

  useEffect(() => {
    // Initial fetch
    fetchDashboardData();

    // Poll every 5 seconds for real-time updates
    const interval = setInterval(fetchDashboardData, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAddMapping = () => {
    if (newMapping.phrase.trim() && newMapping.intent.trim()) {
      const mapping = {
        id: Date.now().toString(),
        custom_phrase: newMapping.phrase.trim(),
        intent: newMapping.intent.trim(),
        priority: 1
      };
      setCommandMappings([...commandMappings, mapping]);
      setNewMapping({ phrase: '', intent: '' });
    }
  };

  const handleEditMapping = (mapping) => {
    setEditingMapping({ ...mapping });
  };

  const handleSaveMapping = () => {
    if (editingMapping.phrase.trim() && editingMapping.intent.trim()) {
      setCommandMappings(commandMappings.map(m =>
        m.id === editingMapping.id ? editingMapping : m
      ));
      setEditingMapping(null);
    }
  };

  const handleDeleteMapping = (mappingId) => {
    setCommandMappings(commandMappings.filter(m => m.id !== mappingId));
  };

  const handleCancelEdit = () => {
    setEditingMapping(null);
  };

  const handleUpdatePrimaryTrigger = () => {
    if (newTriggerWord.trim()) {
      setTriggerWords({
        ...triggerWords,
        primary: newTriggerWord.trim()
      });
      setNewTriggerWord('');
    }
  };

  const handleAddSecondaryTrigger = () => {
    if (newTriggerWord.trim() && !triggerWords.secondary.includes(newTriggerWord.trim())) {
      setTriggerWords({
        ...triggerWords,
        secondary: [...triggerWords.secondary, newTriggerWord.trim()]
      });
      setNewTriggerWord('');
    }
  };

  const handleRemoveSecondaryTrigger = (word) => {
    setTriggerWords({
      ...triggerWords,
      secondary: triggerWords.secondary.filter(w => w !== word)
    });
  };

  const handleSwitchToUser = () => {
    // Update user role to user
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const updatedUser = {
      ...user,
      role: 'user'
    };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    navigate('/user-dashboard');
  };

  const handleSetupPreferences = () => {
    navigate('/setup-wizard');
  };

  const handleUpdateInteractionNeeds = (needs) => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const guardian = JSON.parse(localStorage.getItem('guardian') || '{}');

    // Create mock user ID if not exists
    const userId = user.id || guardian.id || 'user_001';
    const guardianId = guardian.id || userId;

    fetch('/api/guardian-update-preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        guardianId: guardianId,
        userId: userId,
        interactionNeeds: needs
      })
    })
      .then(response => response.json())
      .then(data => {
        console.log('Interaction needs updated:', data);
        setFeedback({ type: 'success', message: 'Interaction needs updated and synced to user' });

        // Show immediate feedback for specific features
        if (needs.cannotSeeClearly) {
          setTimeout(() => {
            setFeedback({
              type: 'info',
              message: '👁️ Voice-first navigation activated for user. User will hear: "Hello. Your dashboard is ready. Say \'Hello Assist\' to begin."'
            });
          }, 1000);
        }

        if (needs.cannotHearClearly) {
          setTimeout(() => {
            setFeedback({
              type: 'info',
              message: '🧏 Silent mode activated for user. All audio disabled, visual+vibration feedback enabled.'
            });
          }, 1000);
        }

        if (needs.difficultySpeaking) {
          setTimeout(() => {
            setFeedback({
              type: 'info',
              message: '🗣️ Speech support activated for user. Voice input hidden, typing and buttons emphasized.'
            });
          }, 1000);
        }

        if (needs.needsSimpleInterface) {
          setTimeout(() => {
            setFeedback({
              type: 'info',
              message: '🧠 Simple interface activated for user. Large icons, minimal UI, encouraging feedback.'
            });
          }, 1000);
        }

        if (needs.comfortableWithTouch) {
          setTimeout(() => {
            setFeedback({
              type: 'info',
              message: '✋ Touch-first interface activated for user. Large tap targets, one-tap controls.'
            });
          }, 1000);
        }
      })
      .catch(error => {
        console.error('Error updating interaction needs:', error);
        setFeedback({ type: 'error', message: 'Failed to update interaction needs' });
      });
  };

  // Dynamic preference update with immediate feedback
  const handleDynamicPreferenceUpdate = (preferenceType, value, featureDescription) => {
    // Update local state immediately
    setConfigData(prev => ({
      ...prev,
      interactionNeeds: {
        ...prev.interactionNeeds,
        [preferenceType]: value
      }
    }));

    // Send to backend immediately
    handleUpdateInteractionNeeds({
      ...configData.interactionNeeds,
      [preferenceType]: value
    });

    // Show immediate feedback
    if (value) {
      setFeedback({
        type: 'success',
        message: `✅ ${featureDescription} activated and synced to user`
      });
    } else {
      setFeedback({
        type: 'info',
        message: `ℹ️ ${featureDescription} deactivated for user`
      });
    }
  };

  // Dynamic support preference update with immediate feedback
  const handleDynamicSupportPreferenceUpdate = (preferenceType, value, featureDescription) => {
    // Update local state immediately
    setConfigData(prev => ({
      ...prev,
      supportPreferences: {
        ...prev.supportPreferences,
        [preferenceType]: value
      }
    }));

    // Send to backend immediately
    handleUpdateSupportPreferences({
      ...configData.supportPreferences,
      [preferenceType]: value
    });

    // Show immediate feedback
    if (value) {
      setFeedback({
        type: 'success',
        message: `✅ ${featureDescription} activated and synced to user`
      });
    } else {
      setFeedback({
        type: 'info',
        message: `ℹ️ ${featureDescription} deactivated for user`
      });
    }
  };

  const handleUpdateSupportPreferences = (preferences) => {
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    const guardian = JSON.parse(localStorage.getItem('guardian') || '{}');

    // Create mock user ID if not exists
    const userId = user.id || guardian.id || 'user_001';
    const guardianId = guardian.id || userId;

    fetch('/api/guardian-update-preferences', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        guardianId: guardianId,
        userId: userId,
        supportPreferences: preferences
      })
    })
      .then(response => response.json())
      .then(data => {
        console.log('Support preferences updated:', data);
        setFeedback({ type: 'success', message: 'Support preferences updated and synced to user' });
      })
      .catch(error => {
        console.error('Error updating support preferences:', error);
        setFeedback({ type: 'error', message: 'Failed to update support preferences' });
      });
  };

  const handleLogout = () => {
    // Clear guardian data from localStorage
    localStorage.removeItem('guardian');
    localStorage.removeItem('connectedUsers');

    // Navigate to landing page
    navigate('/');
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'on': return 'text-green-600 bg-green-100';
      case 'off': return 'text-gray-600 bg-gray-100';
      case 'closed': return 'text-blue-600 bg-blue-100';
      case 'open': return 'text-orange-600 bg-orange-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getMatchedColor = (matched) => {
    return matched ? 'text-green-600 bg-green-100' : 'text-red-600 bg-red-100';
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Users size={32} className="text-green-600" />
              <h1 className="text-2xl font-bold text-gray-900">
                Guardian Dashboard
              </h1>
            </div>
            <div className="flex items-center space-x-4">
              <button
                onClick={handleSwitchToUser}
                className="p-2 rounded-lg border-2 border-gray-300 hover:border-blue-500 hover:bg-blue-50 transition-colors"
                aria-label="Switch to user view"
              >
                <User size={20} />
              </button>
              <button
                onClick={handleLogout}
                className="p-2 rounded-lg border-2 border-gray-300 hover:border-red-500 hover:bg-red-50 transition-colors"
                aria-label="Logout"
              >
                <LogOut size={20} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Feedback Messages */}
      {feedback.message && (
        <div className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-4`}>
          <div className={`p-4 rounded-lg ${feedback.type === 'success' ? 'bg-green-50 border border-green-200 text-green-800' :
            feedback.type === 'error' ? 'bg-red-50 border border-red-200 text-red-800' :
              'bg-blue-50 border border-blue-200 text-blue-800'
            }`}>
            {feedback.message}
          </div>
        </div>
      )}

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Support Options - 2x2 Grid */}
        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center">
            <User size={24} className="mr-2" />
            Select User Interaction Mode
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. Cannot see clearly -> DashboardBlind */}
            <button
              onClick={() => navigate('/dashboard-blind')}
              className="p-8 bg-white border-2 border-gray-200 rounded-xl hover:border-black hover:shadow-lg transition-all text-left flex flex-col h-48 justify-between group"
            >
              <div className="p-3 bg-black text-white rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <Users size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-black">Can't see clearly</h3>
                <p className="text-gray-600">Voice-first navigation with spoken feedback</p>
              </div>
            </button>

            {/* 2. Can't hear clearly -> DashboardDeaf */}
            <button
              onClick={() => navigate('/dashboard-deaf')}
              className="p-8 bg-white border-2 border-gray-200 rounded-xl hover:border-blue-600 hover:shadow-lg transition-all text-left flex flex-col h-48 justify-between group"
            >
              <div className="p-3 bg-blue-100 text-blue-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <VolumeX size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-blue-600">Can't hear clearly</h3>
                <p className="text-gray-600">Visual alerts, haptics, and no audio</p>
              </div>
            </button>

            {/* 3. Cognitive support -> DashboardCognitive */}
            <button
              onClick={() => navigate('/dashboard-cognitive')}
              className="p-8 bg-white border-2 border-gray-200 rounded-xl hover:border-green-600 hover:shadow-lg transition-all text-left flex flex-col h-48 justify-between group"
            >
              <div className="p-3 bg-green-100 text-green-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <Lightbulb size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-green-600">Cognitive support</h3>
                <p className="text-gray-600">Simplified interface with encouraging feedback</p>
              </div>
            </button>

            {/* 4. Can't speak clearly -> DashboardMute */}
            <button
              onClick={() => navigate('/dashboard-mute')}
              className="p-8 bg-white border-2 border-gray-200 rounded-xl hover:border-purple-600 hover:shadow-lg transition-all text-left flex flex-col h-48 justify-between group"
            >
              <div className="p-3 bg-purple-100 text-purple-600 rounded-full w-12 h-12 flex items-center justify-center mb-4">
                <MicOff size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-purple-600">Can't speak clearly</h3>
                <p className="text-gray-600">Touch-first interface, no voice input required</p>
              </div>
            </button>
          </div>
        </div>

        {/* Secondary Features (kept for admin/settings but deemphasized) */}
        <div className="mb-8 border-t border-gray-200 pt-8">
          <h3 className="text-lg font-semibold text-gray-700 mb-4">Advanced Settings</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setIsEditingMappings(true)}
              className="p-4 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors text-left flex items-center"
            >
              <Activity size={20} className="text-gray-600 mr-3" />
              <div>
                <h3 className="font-medium text-gray-900">Command Mappings</h3>
                <p className="text-xs text-gray-500">Configure custom device actions</p>
              </div>
            </button>
            <button
              onClick={() => setShowTriggerSettings(true)}
              className="p-4 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 transition-colors text-left flex items-center"
            >
              <Settings size={20} className="text-gray-600 mr-3" />
              <div>
                <h3 className="font-medium text-gray-900">Trigger Word Settings</h3>
                <p className="text-xs text-gray-500">Manage voice activation words</p>
              </div>
            </button>
          </div>
        </div>

        {/* User Section - Below Features */}
        <div className="w-full">

          {/* Main Content Area */}
          <div className="space-y-6">
            {/* Device Status */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Activity size={20} className="mr-2" />
                Device Status - Your Settings
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {Object.entries(deviceStatus).map(([device, info]) => (
                  <div key={device} className="text-center p-4 bg-gray-50 rounded-lg">
                    <div className="text-2xl font-bold text-gray-900 capitalize mb-2">
                      {device}
                    </div>
                    <div className={`inline-block px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(info.status)}`}>
                      {info.status}
                    </div>
                    <div className="text-xs text-gray-500 mt-2">
                      {info.lastChanged}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Command History */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-4 flex items-center">
                <Activity size={20} className="mr-2" />
                Recent Commands
              </h3>
              <div className="space-y-3">
                {commandHistory.map((cmd, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <div className="font-medium text-gray-900">
                        "{cmd.command}"
                      </div>
                      <div className="text-sm text-gray-600">
                        Intent: {cmd.intent} • {cmd.timestamp}
                      </div>
                    </div>
                    <div className={`px-3 py-1 rounded-full text-sm font-medium ${getMatchedColor(cmd.matched)}`}>
                      {cmd.matched ? 'Matched' : 'Unmatched'}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Stats Summary */}
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Usage Insights</h3>

              {!analyticsData ? (
                <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-lg border-2 border-dashed border-gray-200">
                  <Activity size={32} className="mx-auto mb-2 text-gray-400" />
                  <p>Insights will appear here once sufficient usage data is collected.</p>
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="text-center p-4 bg-blue-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Command Success Rate</h4>
                      <p className="text-sm text-gray-600">85%</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Commands Today</h4>
                      <p className="text-sm text-gray-600">12</p>
                    </div>
                    <div className="text-center p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Custom Phrases</h4>
                      <p className="text-sm text-gray-600">4</p>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Preferred Interaction Type</h4>
                      <p className="text-sm text-gray-600">{analyticsData.preferredInputMode}</p>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Time-based Usage</h4>
                      <p className="text-sm text-gray-600">Most active: {analyticsData.timeOfDayUsage}</p>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Frequent Unmatched Phrases</h4>
                      <p className="text-sm text-gray-600">{analyticsData.frequentFailures?.join(', ') || 'None'}</p>
                    </div>
                    <div className="text-center p-3 bg-gray-50 rounded-lg">
                      <h4 className="font-medium text-gray-900">Emergency Usage</h4>
                      <p className="text-sm text-gray-600">{analyticsData.emergencyFrequency} times</p>
                    </div>
                  </div>
                  <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-sm text-blue-800">
                      <strong>Note:</strong> Only patterns are shown, not raw data. No audio is stored.
                    </p>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      {/* Command Mappings Modal */}
      {isEditingMappings && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-900">Command Mappings</h2>
                <button
                  onClick={() => setIsEditingMappings(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg"
                >
                  <X size={24} />
                </button>
              </div>
              <p className="text-gray-600 mt-2">
                Add custom phrases that trigger specific device actions
              </p>
            </div>

            <div className="p-6">
              {/* Add New Mapping */}
              <div className="mb-6 p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-3">Add New Mapping</h3>
                <div className="flex gap-3">
                  <input
                    type="text"
                    placeholder="Custom phrase (e.g., 'amma light')"
                    value={newMapping.phrase}
                    onChange={(e) => setNewMapping({ ...newMapping, phrase: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <select
                    value={newMapping.intent}
                    onChange={(e) => setNewMapping({ ...newMapping, intent: e.target.value })}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select Intent</option>
                    <option value="LIGHT_ON">Light On</option>
                    <option value="LIGHT_OFF">Light Off</option>
                    <option value="FAN_ON">Fan On</option>
                    <option value="FAN_OFF">Fan Off</option>
                    <option value="DOOR_OPEN">Door Open</option>
                    <option value="DOOR_CLOSE">Door Close</option>
                    <option value="BELL_RING">Bell Ring</option>
                    <option value="BELL_STOP">Bell Stop</option>
                  </select>
                  <button
                    onClick={handleAddMapping}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center"
                  >
                    <Plus size={20} className="mr-2" />
                    Add
                  </button>
                </div>
              </div>

              {/* Existing Mappings */}
              <div className="space-y-3">
                <h3 className="font-semibold text-gray-900">Existing Mappings</h3>
                {commandMappings.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No mappings added yet</p>
                ) : (
                  commandMappings.map((mapping) => (
                    <div key={mapping.id} className="flex items-center justify-between p-3 bg-white border border-gray-200 rounded-lg">
                      {editingMapping?.id === mapping.id ? (
                        <div className="flex items-center gap-3 flex-1">
                          <input
                            type="text"
                            value={editingMapping.custom_phrase}
                            onChange={(e) => setEditingMapping({ ...editingMapping, custom_phrase: e.target.value })}
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                          <select
                            value={editingMapping.intent}
                            onChange={(e) => setEditingMapping({ ...editingMapping, intent: e.target.value })}
                            className="px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                          >
                            <option value="LIGHT_ON">Light On</option>
                            <option value="LIGHT_OFF">Light Off</option>
                            <option value="FAN_ON">Fan On</option>
                            <option value="FAN_OFF">Fan Off</option>
                            <option value="DOOR_OPEN">Door Open</option>
                            <option value="DOOR_CLOSE">Door Close</option>
                            <option value="BELL_RING">Bell Ring</option>
                            <option value="BELL_STOP">Bell Stop</option>
                          </select>
                          <button
                            onClick={handleSaveMapping}
                            className="p-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                          >
                            <Save size={16} />
                          </button>
                          <button
                            onClick={handleCancelEdit}
                            className="p-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
                          >
                            <X size={16} />
                          </button>
                        </div>
                      ) : (
                        <>
                          <div className="flex-1">
                            <div className="font-medium text-gray-900">{mapping.custom_phrase}</div>
                            <div className="text-sm text-gray-600">→ {mapping.intent}</div>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                              Priority {mapping.priority}
                            </span>
                            <button
                              onClick={() => handleEditMapping(mapping)}
                              className="p-2 text-gray-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg"
                            >
                              <Edit2 size={16} />
                            </button>
                            <button
                              onClick={() => handleDeleteMapping(mapping.id)}
                              className="p-2 text-gray-600 hover:text-red-600 hover:bg-red-50 rounded-lg"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ))
                )}
              </div>

              {/* Help Text */}
              <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <h4 className="font-semibold text-blue-900 mb-2">How it works:</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Custom phrases are matched first (Priority 1)</li>
                  <li>• User learns from patterns (Priority 2)</li>
                  <li>• Rule-based matching follows (Priority 3)</li>
                  <li>• Use natural language the user prefers</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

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
                  <X size={24} />
                </button>
              </div>
              <p className="text-gray-600 mt-2">
                Configure trigger words for your account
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
                <h4 className="font-semibold text-yellow-900 mb-2">Trigger Word Guidelines:</h4>
                <ul className="text-sm text-yellow-800 space-y-1">
                  <li>• Use words that are comfortable and natural for the user</li>
                  <li>• Consider the user's language preferences and accent</li>
                  <li>• Emergency words ("Help", "Emergency") always work</li>
                  <li>• Test trigger words in different environments</li>
                  <li>• Keep words simple and easy to pronounce</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

    </div >
  );
};

export default GuardianDashboard;
