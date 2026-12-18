import React, { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './contexts/ThemeContext';
import Layout from './components/Layout';
import { getAuthToken } from './lib/api';

import './styles/theme.css';

const ActiveUsers = lazy(() => import('./pages/ActiveUsers'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Financial = lazy(() => import('./pages/Financial'));
const Instructors = lazy(() => import('./pages/Instructors'));
const KPIDashboard = lazy(() => import('./pages/KPIDashboard'));
const LearnerProgressDetail = lazy(() => import('./pages/LearnerProgressDetail'));
const Learners = lazy(() => import('./pages/Learners'));
const LessonTracking = lazy(() => import('./pages/LessonTracking'));
const LicenseTracking = lazy(() => import('./pages/LicenseTracking'));
const Login = lazy(() => import('./pages/Login'));
const Notifications = lazy(() => import('./pages/Notifications'));
const Packages = lazy(() => import('./pages/Packages'));
const Pricing = lazy(() => import('./pages/Pricing'));
const Progress = lazy(() => import('./pages/Progress'));
const QRCodeTest = lazy(() => import('./pages/QRCodeTest'));
const Questions = lazy(() => import('./pages/Questions'));
const Schedules = lazy(() => import('./pages/Schedules'));
const Settings = lazy(() => import('./pages/Settings'));
const TestManagement = lazy(() => import('./pages/TestManagement'));
const Vehicles = lazy(() => import('./pages/Vehicles'));

const LoadingScreen = () => (
  <div className="flex min-h-screen items-center justify-center bg-background text-text">
    <div className="rounded-md border border-border bg-surface px-4 py-3 text-sm shadow-sm">
      Loading SmartDriveSuite...
    </div>
  </div>
);

function App() {
  const checkAuth = () => {
    // Both the flag and the session token are required. The flag alone only
    // says "somebody logged in before"; the token is what the server accepts.
    return (
      localStorage.getItem('adminAuthenticated') === 'true' &&
      Boolean(getAuthToken())
    );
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
        <Suspense fallback={<LoadingScreen />}>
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
              <Route path="vehicles" element={<Vehicles />} />
              <Route path="financial" element={<Financial />} />
              <Route path="lesson-tracking" element={<LessonTracking />} />
              <Route path="license-tracking" element={<LicenseTracking />} />
              <Route path="test-management" element={<TestManagement />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="pricing" element={<Pricing />} />
              <Route path="active-users" element={<ActiveUsers />} />
              <Route path="settings" element={<Settings />} />
              <Route path="qr-test" element={<QRCodeTest />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </Suspense>
      </Router>
    </ThemeProvider>
  );
}

export default App;
