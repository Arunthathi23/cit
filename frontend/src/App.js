import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import LandingPage from './pages/LandingPage';
import UnifiedLogin from './pages/UnifiedLogin';
import CareLink from './pages/CareLink';
import UserDashboard from './pages/UserDashboard';
import GuardianDashboard from './pages/GuardianDashboard';
import SetupWizard from './pages/SetupWizard';
import ConnectUser from './pages/ConnectUser';

import DashboardBlind from './pages/DashboardBlind';
import DashboardDeaf from './pages/DashboardDeaf';
import DashboardCognitive from './pages/DashboardCognitive';
import DashboardMute from './pages/DashboardMute';
import SmartHomeLight from './pages/SmartHomeLight';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-gray-50">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<UnifiedLogin />} />
          <Route path="/care-link" element={<CareLink />} />
          <Route path="/user-dashboard" element={<UserDashboard />} />
          <Route path="/guardian-dashboard" element={<GuardianDashboard />} />
          <Route path="/setup-wizard" element={<SetupWizard />} />
          <Route path="/connect-user" element={<ConnectUser />} />

          {/* Static Accessibility Dashboards */}
          <Route path="/dashboard-blind" element={<DashboardBlind />} />
          <Route path="/dashboard-deaf" element={<DashboardDeaf />} />
          <Route path="/dashboard-cognitive" element={<DashboardCognitive />} />
          <Route path="/dashboard-mute" element={<DashboardMute />} />
          
          {/* Smart Home Light Controller */}
          <Route path="/smart-home-light" element={<SmartHomeLight />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
