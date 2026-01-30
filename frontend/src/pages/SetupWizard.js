import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, Volume2, Eye, MessageSquare, Brain } from 'lucide-react';

const SetupWizard = () => {
  const navigate = useNavigate();
  const [currentStep, setCurrentStep] = useState(1);
  const [setupData, setSetupData] = useState({
    interactionStyles: [],
    supportPreferences: {
      voiceGuidance: false,
      visualConfirmations: false,
      simplifiedInterface: false,
      personalizedLearning: false
    },
    language: 'en',
    commonPhrases: []
  });
  const [currentPhrase, setCurrentPhrase] = useState('');

  const totalSteps = 4;

  const interactionOptions = [
    { id: 'cannot-see-clearly', label: 'Cannot see clearly', icon: Eye },
    { id: 'cannot-hear-clearly', label: 'Cannot hear clearly', icon: Volume2 },
    { id: 'difficulty-speaking', label: 'Difficulty speaking', icon: MessageSquare },
    { id: 'needs-simple-interface', label: 'Needs very simple interface', icon: Brain },
    { id: 'comfortable-with-touch', label: 'Comfortable with touch', icon: MessageSquare }
  ];

  const supportOptions = [
    { id: 'voiceGuidance', label: 'Voice guidance', description: 'Spoken instructions and feedback' },
    { id: 'visualConfirmations', label: 'Visual confirmations', description: 'Clear visual feedback for actions' },
    { id: 'simplifiedInterface', label: 'Simplified interface', description: 'Fewer options, cleaner layout' },
    { id: 'personalizedLearning', label: 'Personalized learning', description: 'System learns user patterns' }
  ];

  const languages = [
    { code: 'en', name: 'English' },
    { code: 'es', name: 'Spanish' },
    { code: 'fr', name: 'French' },
    { code: 'hi', name: 'Hindi' },
    { code: 'ta', name: 'Tamil' },
    { code: 'te', name: 'Telugu' }
  ];

  const examplePhrases = [
    'Amma light',
    'Kannu theriyala', 
    'Stop that',
    'Turn on light',
    'Fan off'
  ];

  const handleInteractionToggle = (styleId) => {
    setSetupData(prev => ({
      ...prev,
      interactionStyles: prev.interactionStyles.includes(styleId)
        ? prev.interactionStyles.filter(id => id !== styleId)
        : [...prev.interactionStyles, styleId]
    }));
  };

  const handleSupportToggle = (preferenceId) => {
    setSetupData(prev => ({
      ...prev,
      supportPreferences: {
        ...prev.supportPreferences,
        [preferenceId]: !prev.supportPreferences[preferenceId]
      }
    }));
  };

  const handleAddPhrase = () => {
    if (currentPhrase.trim()) {
      setSetupData(prev => ({
        ...prev,
        commonPhrases: [...prev.commonPhrases, currentPhrase.trim()]
      }));
      setCurrentPhrase('');
    }
  };

  const handleRemovePhrase = (index) => {
    setSetupData(prev => ({
      ...prev,
      commonPhrases: prev.commonPhrases.filter((_, i) => i !== index)
    }));
  };

  const handleComplete = () => {
    // Get current user
    const user = JSON.parse(localStorage.getItem('user') || '{}');
    
    // Prepare interaction needs data
    const interactionNeeds = {
      cannotSeeClearly: setupData.interactionStyles.includes('Cannot see clearly'),
      cannotHearClearly: setupData.interactionStyles.includes('Cannot hear clearly'),
      difficultySpeaking: setupData.interactionStyles.includes('Difficulty speaking'),
      needsSimpleInterface: setupData.interactionStyles.includes('Needs very simple interface'),
      comfortableWithTouch: setupData.interactionStyles.includes('Comfortable with touch')
    };
    
    // Prepare support preferences data (convert object to array for processing)
    const supportPreferencesArray = Object.keys(setupData.supportPreferences)
      .filter(key => setupData.supportPreferences[key]);
    
    const supportPreferences = {
      voiceGuidance: setupData.supportPreferences.voiceGuidance || false,
      visualConfirmations: setupData.supportPreferences.visualConfirmations || false,
      simplifiedInterface: setupData.supportPreferences.simplifiedInterface || false,
      personalizedLearning: setupData.supportPreferences.personalizedLearning || false
    };
    
    // Save to backend
    fetch('/api/interaction-needs', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        userId: user.id,
        needs: interactionNeeds
      })
    })
    .then(response => response.json())
    .then(data => {
      console.log('Interaction needs saved:', data);
      
      // Save support preferences
      return fetch('/api/support-preferences', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId: user.id,
          preferences: supportPreferences
        })
      });
    })
    .then(response => response.json())
    .then(data => {
      console.log('Support preferences saved:', data);
      
      // Save to localStorage as backup
      const updatedUser = {
        ...user,
        preferences: {
          interactionNeeds: interactionNeeds,
          supportPreferences: supportPreferences
        },
        adaptations: data.profile?.adaptations || {}
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.setItem('userPreferences', JSON.stringify({
        interactionNeeds: interactionNeeds,
        supportPreferences: supportPreferences
      }));
      
      // Mark setup as completed
      localStorage.setItem('hasCompletedSetup', 'true');
      
      // Navigate to user dashboard
      navigate('/user-dashboard');
    })
    .catch(error => {
      console.error('Error saving preferences:', error);
      // Still proceed with localStorage fallback
      const updatedUser = {
        ...user,
        preferences: {
          interactionNeeds: interactionNeeds,
          supportPreferences: supportPreferences
        }
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
      localStorage.setItem('userPreferences', JSON.stringify({
        interactionNeeds: interactionNeeds,
        supportPreferences: supportPreferences
      }));
      localStorage.setItem('hasCompletedSetup', 'true');
      navigate('/user-dashboard');
    });
  };

  const handleNext = () => {
    if (currentStep < totalSteps) {
      setCurrentStep(currentStep + 1);
    } else {
      handleComplete();
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1);
    } else {
      navigate('/guardian-dashboard');
    }
  };

  const renderStep = () => {
    switch (currentStep) {
      case 1:
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Interaction Needs</h2>
            <p className="text-gray-600 mb-6">Select all that apply (this information is not shown to the user):</p>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {interactionOptions.map((option) => {
                const Icon = option.icon;
                const isSelected = setupData.interactionStyles.includes(option.id);
                
                return (
                  <button
                    key={option.id}
                    onClick={() => handleInteractionToggle(option.id)}
                    className={`p-4 border-2 rounded-lg transition-all duration-200 flex items-center space-x-3 ${
                      isSelected
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <Icon size={24} className={isSelected ? 'text-green-600' : 'text-gray-600'} />
                    <span className={`font-medium ${isSelected ? 'text-green-900' : 'text-gray-900'}`}>
                      {option.label}
                    </span>
                    {isSelected && <Check size={20} className="text-green-600 ml-auto" />}
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 2:
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Support Preferences</h2>
            <p className="text-gray-600 mb-6">Choose the supports that would be most helpful:</p>
            
            <div className="space-y-4 mb-8">
              {supportOptions.map((option) => {
                const isEnabled = setupData.supportPreferences[option.id];
                
                return (
                  <button
                    key={option.id}
                    onClick={() => handleSupportToggle(option.id)}
                    className={`w-full p-4 border-2 rounded-lg transition-all duration-200 text-left ${
                      isEnabled
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className={`font-semibold ${isEnabled ? 'text-green-900' : 'text-gray-900'}`}>
                          {option.label}
                        </h3>
                        <p className={`text-sm mt-1 ${isEnabled ? 'text-green-700' : 'text-gray-600'}`}>
                          {option.description}
                        </p>
                      </div>
                      {isEnabled && <Check size={20} className="text-green-600 flex-shrink-0 ml-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );

      case 3:
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Language & Expressions</h2>
            <p className="text-gray-600 mb-6">Set up language preferences and common phrases:</p>
            
            <div className="mb-6">
              <label className="block text-lg font-medium text-gray-700 mb-2">
                Preferred Language
              </label>
              <select
                value={setupData.language}
                onChange={(e) => setSetupData(prev => ({ ...prev, language: e.target.value }))}
                className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                {languages.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="mb-6">
              <label className="block text-lg font-medium text-gray-700 mb-2">
                Common Phrases the User Uses
              </label>
              <div className="flex space-x-2 mb-3">
                <input
                  type="text"
                  value={currentPhrase}
                  onChange={(e) => setCurrentPhrase(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddPhrase()}
                  placeholder="Enter a phrase"
                  className="flex-1 px-4 py-2 border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                />
                <button
                  onClick={handleAddPhrase}
                  className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Add
                </button>
              </div>
              
              {setupData.commonPhrases.length > 0 && (
                <div className="space-y-2">
                  {setupData.commonPhrases.map((phrase, index) => (
                    <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <span className="text-gray-900">{phrase}</span>
                      <button
                        onClick={() => handleRemovePhrase(index)}
                        className="text-red-600 hover:text-red-800"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
              
              <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Examples:</strong> {examplePhrases.join(', ')}
                </p>
              </div>
            </div>
          </div>
        );

      case 4:
        return (
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-6">Summary</h2>
            <p className="text-gray-600 mb-6">Review the preferences you've selected:</p>
            
            <div className="space-y-6 mb-8">
              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Interaction Styles</h3>
                <div className="flex flex-wrap gap-2">
                  {setupData.interactionStyles.length > 0 ? (
                    setupData.interactionStyles.map((style) => (
                      <span key={style} className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm">
                        {interactionOptions.find(opt => opt.id === style)?.label}
                      </span>
                    ))
                  ) : (
                    <span className="text-gray-500">None selected</span>
                  )}
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Support Preferences</h3>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(setupData.supportPreferences)
                    .filter(([_, enabled]) => enabled)
                    .map(([key]) => (
                      <span key={key} className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm">
                        {supportOptions.find(opt => opt.id === key)?.label}
                      </span>
                    ))}
                </div>
              </div>

              <div className="p-4 bg-gray-50 rounded-lg">
                <h3 className="font-semibold text-gray-900 mb-2">Language</h3>
                <p>{languages.find(lang => lang.code === setupData.language)?.name}</p>
              </div>

              {setupData.commonPhrases.length > 0 && (
                <div className="p-4 bg-gray-50 rounded-lg">
                  <h3 className="font-semibold text-gray-900 mb-2">Common Phrases</h3>
                  <div className="flex flex-wrap gap-2">
                    {setupData.commonPhrases.map((phrase, index) => (
                      <span key={index} className="px-3 py-1 bg-purple-100 text-purple-800 rounded-full text-sm">
                        {phrase}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        {/* Back Button */}
        <button
          onClick={handleBack}
          className="mb-6 flex items-center text-gray-600 hover:text-gray-900 transition-colors"
        >
          <ArrowLeft size={20} className="mr-2" />
          {currentStep === 1 ? 'Back to Dashboard' : 'Previous Step'}
        </button>

        {/* Progress Bar */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium text-gray-700">
              Step {currentStep} of {totalSteps}
            </span>
            <span className="text-sm font-medium text-gray-700">
              {Math.round((currentStep / totalSteps) * 100)}%
            </span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-green-600 h-2 rounded-full transition-all duration-300"
              style={{ width: `${(currentStep / totalSteps) * 100}%` }}
            ></div>
          </div>
        </div>

        {/* Setup Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          {renderStep()}

          {/* Navigation Buttons */}
          <div className="flex justify-between mt-8">
            <button
              onClick={handleBack}
              className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              {currentStep === 1 ? 'Cancel' : 'Back'}
            </button>
            
            <button
              onClick={handleNext}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center space-x-2"
            >
              <span>{currentStep === totalSteps ? 'Start Using' : 'Next'}</span>
              <ArrowRight size={20} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SetupWizard;
