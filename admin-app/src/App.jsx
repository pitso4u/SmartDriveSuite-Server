import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import KPIDashboard from './pages/KPIDashboard';
import Learners from './pages/Learners';
import Instructors from './pages/Instructors';
import Schedules from './pages/Schedules';
import Questions from './pages/Questions';
import Progress from './pages/Progress';
import LearnerProgressDetail from './pages/LearnerProgressDetail';
import Packages from './pages/Packages';
import Settings from './pages/Settings';
import Login from './pages/Login';
import QRCodeTest from './pages/QRCodeTest';

// NEW ENHANCED PAGES
import Vehicles from './pages/Vehicles';
import Financial from './pages/Financial';
import LicenseTracking from './pages/LicenseTracking';
import TestManagement from './pages/TestManagement';
import Notifications from './pages/Notifications';
import Pricing from './pages/Pricing';
import LessonTracking from './pages/LessonTracking';
import ActiveUsers from './pages/ActiveUsers';

// Import theme CSS
import './styles/theme.css';

function App() {
  const checkAuth = () => {
    return localStorage.getItem('adminAuthenticated') === 'true';
  };

  const ProtectedRoute = ({ children }) => {
    const authenticated = checkAuth();
    if (!authenticated) {
      return <Navigate to="/login" replace />;
    }
    return children;
  };

  return (
    <ThemeProvider>
      <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="kpi-dashboard" element={<KPIDashboard />} />
            <Route path="learners" element={<Learners />} />
            <Route path="instructors" element={<Instructors />} />
            <Route path="schedules" element={<Schedules />} />
            <Route path="questions" element={<Questions />} />
            <Route path="progress" element={<Progress />} />
            <Route path="progress/learner/:learnerId" element={<LearnerProgressDetail />} />
            <Route path="packages" element={<Packages />} />
            
            {/* NEW ENHANCED ROUTES */}
            <Route path="vehicles" element={<Vehicles />} />
            <Route path="financial" element={<Financial />} />
            <Route path="lesson-tracking" element={<LessonTracking />} />
            <Route path="active-users" element={<ActiveUsers />} />
            
            <Route path="settings" element={<Settings />} />
            <Route path="qr-test" element={<QRCodeTest />} />
          </Route>
        </Routes>
      </Router>
    </ThemeProvider>
  );
}

export default App;
