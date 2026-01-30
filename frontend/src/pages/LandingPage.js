import React from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mic, Lightbulb, Settings } from 'lucide-react';

const LandingPage = () => {
  const navigate = useNavigate();

  const handleUserClick = () => {
    navigate('/user-login');
  };

  const handleGuardianClick = () => {
    navigate('/guardian-login');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex flex-col items-center justify-center p-4">
      {/* Main Content */}
      <main className="w-full max-w-4xl mx-auto text-center mb-12">
        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-4">
          Inclusive Speech Command System
        </h1>
        <p className="text-xl md:text-2xl text-gray-600 mb-12">
          Control things your way — right now.
        </p>
        
        {/* Login Section */}
        <div className="max-w-md mx-auto">
          <div className="space-y-4">
            <button
              onClick={() => navigate('/login')}
              className="w-full bg-blue-600 text-white py-4 px-6 rounded-xl font-semibold hover:bg-blue-700 transition-all transform hover:scale-105 flex items-center justify-center"
            >
              <User size={20} className="mr-2" />
              Sign In / Create Account
            </button>
            <p className="text-sm text-gray-600 text-center">
              Single login for users and guardians
            </p>
          </div>
        </div>

        {/* Accessibility Features Info */}
        <div className="bg-white rounded-lg p-6 border border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">
            Accessibility Features
          </h3>
          <ul className="text-left text-gray-600 space-y-2 max-w-2xl mx-auto">
            <li>• Voice commands with customizable trigger words</li>
            <li>• Large, easy-to-click device controls</li>
            <li>• Screen reader and keyboard navigation support</li>
            <li>• Visual and audio feedback options</li>
            <li>• Personalized command learning</li>
          </ul>
        </div>
      </main>

      {/* Footer */}
      <footer className="text-center text-gray-500 text-sm">
        <p>Designed for everyone • Control things your way</p>
      </footer>
    </div>
  );
};

export default LandingPage;
