import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Camera, CheckCircle, AlertCircle } from 'lucide-react';

const ConnectUser = () => {
  const navigate = useNavigate();
  const [careLinkId, setCareLinkId] = useState('');
  const [isScanning, setIsScanning] = useState(false);
  const [connectionStatus, setConnectionStatus] = useState('idle'); // idle, connecting, success, error
  const [errorMessage, setErrorMessage] = useState('');
  const [connectedUser, setConnectedUser] = useState(null);

  useEffect(() => {
    // Check if there's a pending care link from URL or localStorage
    const pendingCareLink = localStorage.getItem('pendingCareLink');
    if (pendingCareLink) {
      setCareLinkId(pendingCareLink);
      localStorage.removeItem('pendingCareLink');
    }
  }, []);

  const handleCareLinkSubmit = async (e) => {
    e.preventDefault();
    if (!careLinkId.trim()) {
      setErrorMessage('Please enter a Care Link ID');
      return;
    }
    
    await connectUser(careLinkId);
  };

  const connectUser = async (linkId) => {
    setConnectionStatus('connecting');
    setErrorMessage('');
    
    try {
      // Simulate API call to connect user
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock successful connection
      const mockUser = {
        id: 'user_' + Date.now(),
        name: 'User ' + linkId.slice(-4),
        careLinkId: linkId,
        connectedAt: new Date().toISOString()
      };
      
      setConnectedUser(mockUser);
      setConnectionStatus('success');
      
      // Store connected user
      const existingUsers = JSON.parse(localStorage.getItem('connectedUsers') || '[]');
      existingUsers.push(mockUser);
      localStorage.setItem('connectedUsers', JSON.stringify(existingUsers));
      
      // Auto-redirect to setup wizard after 2 seconds
      setTimeout(() => {
        navigate('/setup-wizard');
      }, 2000);
      
    } catch (error) {
      setConnectionStatus('error');
      setErrorMessage('Failed to connect. Please check the Care Link ID and try again.');
    }
  };

  const handleScanQR = () => {
    setIsScanning(true);
    // In a real implementation, this would open camera for QR scanning
    // For now, we'll simulate a successful scan after 3 seconds
    setTimeout(() => {
      const mockScannedId = 'CARE_' + Date.now().toString(36).toUpperCase();
      setCareLinkId(mockScannedId);
      setIsScanning(false);
      connectUser(mockScannedId);
    }, 3000);
  };

  const handleBack = () => {
    navigate('/guardian-dashboard');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        {/* Back Button */}
        <button
          onClick={handleBack}
          className="mb-6 flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          aria-label="Go back to guardian dashboard"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back to Dashboard
        </button>

        <div className="bg-white rounded-2xl shadow-xl p-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2 text-center">
            Connect a User
          </h1>
          <p className="text-gray-600 text-center mb-8">
            Enter their Care Link ID or scan the QR code
          </p>

          {/* Connection Status */}
          {connectionStatus === 'success' && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center">
              <CheckCircle size={24} className="text-green-600 mr-3" />
              <div>
                <h3 className="font-semibold text-green-900">Connection Successful!</h3>
                <p className="text-sm text-green-800">
                  Connected to {connectedUser?.name}. Redirecting to setup...
                </p>
              </div>
            </div>
          )}

          {connectionStatus === 'error' && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center">
              <AlertCircle size={24} className="text-red-600 mr-3" />
              <div>
                <h3 className="font-semibold text-red-900">Connection Failed</h3>
                <p className="text-sm text-red-800">{errorMessage}</p>
              </div>
            </div>
          )}

          {connectionStatus === 'connecting' && (
            <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
              <div className="flex items-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mr-3"></div>
                <p className="text-blue-800">Connecting to user...</p>
              </div>
            </div>
          )}

          {/* QR Scanner Section */}
          <div className="mb-6">
            <button
              onClick={handleScanQR}
              disabled={isScanning || connectionStatus === 'connecting'}
              className="w-full btn-accessible border-2 border-gray-300 text-gray-700 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              <Camera size={20} />
              <span>{isScanning ? 'Scanning...' : 'Scan QR Code'}</span>
            </button>
            
            {isScanning && (
              <div className="mt-4 p-4 bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg">
                <div className="flex flex-col items-center">
                  <div className="animate-pulse">
                    <Camera size={48} className="text-gray-400 mb-2" />
                  </div>
                  <p className="text-gray-600 text-center">Position QR code within camera view</p>
                </div>
              </div>
            )}
          </div>

          {/* Care Link Input */}
          <div className="mb-6">
            <div className="text-center text-gray-500 mb-3">Or</div>
            <form onSubmit={handleCareLinkSubmit}>
              <label htmlFor="careLinkId" className="block text-lg font-medium text-gray-700 mb-2">
                Care Link ID
              </label>
              <input
                type="text"
                id="careLinkId"
                value={careLinkId}
                onChange={(e) => setCareLinkId(e.target.value.toUpperCase())}
                className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 font-mono"
                placeholder="Enter CARE_XXXXXXXX"
                disabled={connectionStatus === 'connecting'}
              />
              <button
                type="submit"
                disabled={connectionStatus === 'connecting' || !careLinkId.trim()}
                className="w-full mt-3 btn-accessible bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {connectionStatus === 'connecting' ? 'Connecting...' : 'Connect'}
              </button>
            </form>
          </div>

          {/* Help Text */}
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <h3 className="font-semibold text-blue-900 mb-2">How to connect:</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• Ask the user for their Care Link ID</li>
              <li>• Or scan their QR code</li>
              <li>• Once connected, you can configure their preferences</li>
              <li>• Users can disconnect at any time</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ConnectUser;
