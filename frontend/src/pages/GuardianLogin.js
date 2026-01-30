import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Eye, EyeOff, Users, Link } from 'lucide-react';

const GuardianLogin = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [formData, setFormData] = useState({
    email: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState({});
  const [connectedUsers, setConnectedUsers] = useState([]);

  useEffect(() => {
    // Check if there's a care link parameter from URL
    const careLinkId = searchParams.get('care');
    if (careLinkId) {
      // Store care link for connection process
      localStorage.setItem('pendingCareLink', careLinkId);
    }
    
    // Load connected users from localStorage (in real app, from API)
    const users = JSON.parse(localStorage.getItem('connectedUsers') || '[]');
    setConnectedUsers(users);
  }, [searchParams]);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
    if (errors[name]) {
      setErrors(prev => ({
        ...prev,
        [name]: ''
      }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Store guardian data
      localStorage.setItem('guardian', JSON.stringify({
        id: 'guardian_' + Date.now(),
        email: formData.email
      }));
      
      // Check if there's a pending care link connection
      const pendingCareLink = localStorage.getItem('pendingCareLink');
      if (pendingCareLink) {
        navigate('/connect-user');
      } else {
        navigate('/guardian-dashboard');
      }
    } catch (error) {
      setErrors({ general: 'Login failed. Please try again.' });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBack = () => {
    navigate('/');
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        {/* Back Button */}
        <button
          onClick={handleBack}
          className="mb-6 flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          aria-label="Go back to landing page"
        >
          <ArrowLeft size={20} className="mr-2" />
          Back
        </button>

        {/* Login Form */}
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="flex items-center justify-center mb-4">
            <Users size={40} className="text-green-600 mr-3" />
            <h1 className="text-3xl font-bold text-gray-900">
              Guardian Login
            </h1>
          </div>
          
          <p className="text-gray-600 text-center mb-8">
            Sign in to monitor and configure settings
          </p>

          {/* Connected Users Display */}
          {connectedUsers.length > 0 && (
            <div className="mb-6 p-4 bg-green-50 border border-green-200 rounded-lg">
              <h3 className="font-semibold text-green-900 mb-2 flex items-center">
                <Link size={16} className="mr-2" />
                Connected Users
              </h3>
              <ul className="text-sm text-green-800 space-y-1">
                {connectedUsers.map((user, index) => (
                  <li key={index}>• {user.name}</li>
                ))}
              </ul>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Email Field */}
            <div>
              <label htmlFor="email" className="block text-lg font-medium text-gray-700 mb-2">
                Email
              </label>
              <input
                type="email"
                id="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500"
                required
                aria-required="true"
                placeholder="Enter your email"
              />
              {errors.email && (
                <p className="mt-1 text-sm text-red-600" role="alert">
                  {errors.email}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div>
              <label htmlFor="password" className="block text-lg font-medium text-gray-700 mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  id="password"
                  name="password"
                  value={formData.password}
                  onChange={handleInputChange}
                  className="w-full px-4 py-3 text-lg border-2 border-gray-300 rounded-lg focus:border-green-500 focus:outline-none focus:ring-2 focus:ring-green-500 pr-12"
                  required
                  aria-required="true"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              {errors.password && (
                <p className="mt-1 text-sm text-red-600" role="alert">
                  {errors.password}
                </p>
              )}
            </div>

            {/* General Error */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 text-red-800 px-4 py-3 rounded-lg" role="alert">
                {errors.general}
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading}
              className="w-full btn-accessible bg-green-600 text-white hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? 'Signing in...' : 'Sign In as Guardian'}
            </button>
          </form>

          {/* Help Text */}
          <div className="mt-6 text-center text-sm text-gray-600">
            <p>New guardian? Your account will be created automatically.</p>
            <p className="mt-2">
              Have a Care Link ID?{' '}
              <button
                onClick={() => navigate('/connect-user')}
                className="text-green-600 hover:text-green-800 font-medium"
              >
                Connect a User
              </button>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default GuardianLogin;
