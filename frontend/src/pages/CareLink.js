import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Share2, ArrowRight, SkipForward, Copy, Check } from 'lucide-react';
import QRCode from 'qrcode';

const CareLink = () => {
  const navigate = useNavigate();
  const [careLinkId, setCareLinkId] = useState('');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    // Generate care link ID and QR code
    const generateCareLink = async () => {
      const userData = JSON.parse(localStorage.getItem('user') || '{}');
      setUser(userData);
      
      // Generate unique care link ID
      const linkId = 'CARE_' + Date.now().toString(36).toUpperCase();
      setCareLinkId(linkId);
      
      // Generate QR code
      try {
        const qrDataUrl = await QRCode.toDataURL(linkId, {
          width: 200,
          margin: 2,
          color: {
            dark: '#000000',
            light: '#FFFFFF'
          }
        });
        setQrCodeUrl(qrDataUrl);
      } catch (err) {
        console.error('Error generating QR code:', err);
      }
    };

    generateCareLink();
  }, []);

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Care Link Connection',
          text: `Connect with me using Care Link ID: ${careLinkId}`,
          url: window.location.origin + '/guardian-login?care=' + careLinkId
        });
      } catch (err) {
        console.log('Share cancelled or failed:', err);
      }
    } else {
      // Fallback: copy to clipboard
      handleCopy();
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(careLinkId);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error('Failed to copy:', err);
    }
  };

  const handleSkip = () => {
    // Allow limited dashboard access
    navigate('/user-dashboard');
  };

  const handleContinue = () => {
    navigate('/user-dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-4 text-center">
            Your Care Link
          </h1>
          
          <p className="text-gray-600 text-center mb-8">
            Someone you trust can make this even easier for you.
          </p>

          {/* Care Link ID Display */}
          <div className="bg-gray-50 border-2 border-dashed border-gray-300 rounded-xl p-6 mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Care Link ID
            </label>
            <div className="flex items-center justify-between bg-white border-2 border-gray-300 rounded-lg p-4">
              <span className="text-xl font-mono font-bold text-gray-900">
                {careLinkId}
              </span>
              <button
                onClick={handleCopy}
                className="flex items-center space-x-2 px-3 py-2 text-sm bg-accessibility-focus text-white rounded-lg hover:bg-blue-700 transition-colors"
                aria-label="Copy Care Link ID"
              >
                {copied ? <Check size={16} /> : <Copy size={16} />}
                <span>{copied ? 'Copied!' : 'Copy'}</span>
              </button>
            </div>
          </div>

          {/* QR Code Display */}
          {qrCodeUrl && (
            <div className="flex flex-col items-center mb-6">
              <div className="bg-white p-4 rounded-lg border-2 border-gray-200">
                <img 
                  src={qrCodeUrl} 
                  alt="QR Code for Care Link connection" 
                  className="w-48 h-48"
                />
              </div>
              <p className="text-sm text-gray-600 mt-2 text-center">
                Share this QR code or Care Link ID with your guardian
              </p>
            </div>
          )}

          {/* Action Buttons */}
          <div className="space-y-3">
            <button
              onClick={handleShare}
              className="w-full btn-accessible bg-accessibility-focus text-white hover:bg-blue-700 flex items-center justify-center space-x-2"
            >
              <Share2 size={20} />
              <span>Share Care Link</span>
            </button>

            <button
              onClick={handleContinue}
              className="w-full btn-accessible bg-accessibility-success text-white hover:bg-green-700 flex items-center justify-center space-x-2"
            >
              <ArrowRight size={20} />
              <span>Later</span>
            </button>

            <button
              onClick={handleSkip}
              className="w-full btn-accessible border-2 border-gray-300 text-gray-700 hover:bg-gray-50 flex items-center justify-center space-x-2"
            >
              <SkipForward size={20} />
              <span>Skip for now</span>
            </button>
          </div>

          {/* Help Text */}
          <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">What happens next?</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Your guardian will use this ID to connect with you</li>
              <li>• They can help configure your preferences</li>
              <li>• You can start using the system right away</li>
              <li>• Settings can be changed anytime</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CareLink;
