import React, { useState } from 'react';
import { Link, useLocation, Outlet } from 'react-router-dom';
import { 
  Users, 
  Calendar, 
  BarChart3, 
  Settings, 
  Menu, 
  X, 
  LogOut,
  Home,
  Package,
  FileText,
  QrCode,
  Car,
  DollarSign,
  BookOpen,
  Bell,
  GraduationCap,
  ClipboardCheck,
  Calculator,
  Wifi
} from 'lucide-react';
import ThemeSelector from './ThemeSelector';
import { endpoints, setAuthToken } from '../lib/api';
import { getDeviceId } from '../utils/deviceId';

const navigation = [
  { name: 'Dashboard', href: '/', icon: Home },
  { name: 'KPI Dashboard', href: '/kpi-dashboard', icon: BarChart3 },
  { name: 'Learners', href: '/learners', icon: Users },
  { name: 'Instructors', href: '/instructors', icon: Users },
  { name: 'Schedules', href: '/schedules', icon: Calendar },
  { name: 'Questions', href: '/questions', icon: FileText },
  { name: 'Progress Tracking', href: '/progress', icon: BarChart3 },
  { name: 'Packages', href: '/packages', icon: Package },
  { name: 'Vehicle Management', href: '/vehicles', icon: Car },
  { name: 'Financial Management', href: '/financial', icon: DollarSign },
  { name: 'Lesson Tracking', href: '/lesson-tracking', icon: BookOpen },
  { name: 'License Tracking', href: '/license-tracking', icon: GraduationCap },
  { name: 'Test Management', href: '/test-management', icon: ClipboardCheck },
  { name: 'Notifications', href: '/notifications', icon: Bell },
  { name: 'Pricing', href: '/pricing', icon: Calculator },
  { name: 'Active Users', href: '/active-users', icon: Wifi },
  { name: 'QR Code', href: '/qr-test', icon: QrCode },
  { name: 'Settings', href: '/settings', icon: Settings },
];

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const handleLogout = async () => {
    try {
      // Get username and deviceId for session logout
      const adminUser = JSON.parse(localStorage.getItem('adminUser') || '{}');
      const deviceId = getDeviceId();
      
      if (adminUser.username && deviceId) {
        // Try to mark session as offline (don't block logout if it fails)
        try {
          await endpoints.sessions.logout(adminUser.username, deviceId);
        } catch (error) {
          console.warn('Failed to logout session on server:', error);
        }
      }
    } catch (error) {
      console.warn('Error during logout:', error);
    } finally {
      // Drop the session token as well as the flags, otherwise a stale token
      // would be sent with the next login attempt.
      setAuthToken(null);
      localStorage.removeItem('adminAuthenticated');
      localStorage.removeItem('adminUser');
      window.location.href = '/login';
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Mobile sidebar */}
      <div className={`fixed inset-0 z-50 lg:hidden ${sidebarOpen ? 'block' : 'hidden'}`}>
        <div className="fixed inset-0 bg-gray-600 bg-opacity-75" onClick={() => setSidebarOpen(false)} />
        <div className="fixed inset-y-0 left-0 flex w-64 flex-col bg-surface">
          <div className="flex h-16 items-center justify-between px-4">
            <h1 className="text-xl font-bold text-text">Server Admin</h1>
            <button
              onClick={() => setSidebarOpen(false)}
              className="text-textSecondary hover:text-text"
            >
              <X className="h-6 w-6" />
            </button>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-textSecondary hover:bg-background hover:text-text'
                  }`}
                  onClick={() => setSidebarOpen(false)}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-4">
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-2 py-2 text-sm font-medium text-textSecondary hover:bg-background hover:text-text rounded-md transition-colors"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Desktop sidebar */}
      <div className="hidden lg:fixed lg:inset-y-0 lg:flex lg:w-64 lg:flex-col">
        <div className="flex flex-col flex-grow bg-surface border-r border-border">
          <div className="flex h-16 items-center px-4">
            <h1 className="text-xl font-bold text-text">Server Admin</h1>
          </div>
          <nav className="flex-1 space-y-1 px-2 py-4">
            {navigation.map((item) => {
              const isActive = location.pathname === item.href;
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  className={`group flex items-center px-2 py-2 text-sm font-medium rounded-md transition-colors ${
                    isActive
                      ? 'bg-primary text-white'
                      : 'text-textSecondary hover:bg-background hover:text-text'
                  }`}
                >
                  <item.icon className="mr-3 h-5 w-5" />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          <div className="border-t border-border p-4">
            <button
              onClick={handleLogout}
              className="flex w-full items-center px-2 py-2 text-sm font-medium text-textSecondary hover:bg-background hover:text-text rounded-md transition-colors"
            >
              <LogOut className="mr-3 h-5 w-5" />
              Logout
            </button>
          </div>
        </div>
      </div>

      {/* Main content */}
      <div className="lg:pl-64">
        <div className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-x-4 border-b border-border bg-surface px-4 shadow-sm sm:gap-x-6 sm:px-6 lg:px-8">
          <button
            type="button"
            className="-m-2.5 p-2.5 text-textSecondary lg:hidden hover:text-text"
            onClick={() => setSidebarOpen(true)}
          >
            <Menu className="h-6 w-6" />
          </button>
          <div className="flex flex-1 gap-x-4 self-stretch lg:gap-x-6">
            <div className="flex flex-1"></div>
            <div className="flex items-center gap-x-4">
              <ThemeSelector />
            </div>
          </div>
        </div>

        <main className="py-6">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
}
