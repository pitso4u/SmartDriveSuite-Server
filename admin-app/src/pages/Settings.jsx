import React, { useState, useEffect, useRef } from 'react';
import { 
  Save, 
  Settings as SettingsIcon, 
  Cpu, 
  HardDrive, 
  Database, 
  Activity, 
  AlertCircle, 
  CheckCircle, 
  Clock, 
  Server, 
  Network, 
  Shield, 
  Zap,
  RefreshCw,
  Wrench,
  FileText,
  BarChart3,
  Monitor,
  Thermometer,
  Gauge,
  Palette,
  Archive,
  Users,
  Calendar,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Eye,
  RotateCcw,
  GraduationCap,
  ClipboardCheck,
  Bell,
  Calculator
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { useTheme } from '../contexts/ThemeContext';
import LicenseTracking from './LicenseTracking';
import TestManagement from './TestManagement';
import Notifications from './Notifications';
import Pricing from './Pricing';
import ServerConfig from '../components/ServerConfig';
import { getStoredServerIP } from '../utils/serverDiscovery';

const StatusBadge = ({ status, children }) => {
  const getStatusColor = (status) => {
    switch (status) {
      case 'healthy': return 'bg-success text-white neon-glow-soft';
      case 'warning': return 'bg-warning text-white neon-glow-soft';
      case 'unhealthy': return 'bg-error text-white neon-glow-soft';
      default: return 'bg-secondary text-white neon-glow-soft';
    }
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(status)} neon-pulse`}>
      {children}
    </span>
  );
};

const MetricCard = ({ title, value, unit, icon: Icon, color, loading = false, subtitle }) => (
  <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <div className={`p-3 rounded-full ${color} neon-glow-soft`}>
          <Icon className="h-6 w-6 text-white" />
        </div>
        <div className="ml-4">
          <p className="text-sm font-medium text-textSecondary">{title}</p>
          {loading ? (
            <div className="animate-pulse bg-border h-8 w-16 rounded mt-1"></div>
          ) : (
            <p className="text-2xl font-semibold text-text">{value}</p>
          )}
          {subtitle && (
            <p className="text-xs text-textSecondary mt-1">{subtitle}</p>
          )}
        </div>
      </div>
      {loading && (
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary neon-glow"></div>
      )}
    </div>
  </div>
);

const HealthCheckCard = ({ title, status, message, details, icon: Icon }) => (
  <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
    <div className="flex items-center justify-between">
      <div className="flex items-center">
        <Icon className={`h-5 w-5 neon-glow-soft ${
          status === 'healthy' ? 'text-success' :
          status === 'warning' ? 'text-warning' :
          status === 'unhealthy' ? 'text-error' :
          'text-textSecondary'
        }`} />
        <div className="ml-3">
          <h3 className="text-sm font-medium text-text">{title}</h3>
          <p className="text-sm text-textSecondary">{message}</p>
        </div>
      </div>
      <StatusBadge status={status}>
        {status === 'healthy' ? 'OK' : status === 'warning' ? 'Warning' : status === 'unhealthy' ? 'Error' : 'Unknown'}
      </StatusBadge>
    </div>
    {details && (
      <div className="mt-3 pt-3 border-t border-border">
        <p className="text-xs text-textSecondary">{details}</p>
      </div>
    )}
  </div>
);

export default function Settings() {
  const { currentTheme, changeTheme, getAllThemes } = useTheme();
  const [activeTab, setActiveTab] = useState('system');
  const [settings, setSettings] = useState({
    org_name: '',
    maintenance_mode: false,
    timezone: '',
    logo_url: '',
    favicon_url: '',
    max_upload_size: '',
    session_timeout: '',
    enable_notifications: true,
    enable_logging: true,
    backup_frequency: 'daily',
    archive_frequency: '3months',
    archive_inactive_days: 10,
    manual_receipt_entry: false
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [systemPerformance, setSystemPerformance] = useState(null);
  const [systemHealth, setSystemHealth] = useState(null);
  const [systemConfig, setSystemConfig] = useState(null);
  const [performanceMetrics, setPerformanceMetrics] = useState(null);
  const [systemLogs, setSystemLogs] = useState([]);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [archiveStats, setArchiveStats] = useState(null);
  const [archiving, setArchiving] = useState(false);
  const intervalRef = useRef(null);

  const tabs = [
    { id: 'system', name: 'System Settings', icon: SettingsIcon },
    { id: 'network', name: 'Network &amp; Server', icon: Network },
    { id: 'license', name: 'License Tracking', icon: GraduationCap },
    { id: 'tests', name: 'Test Management', icon: ClipboardCheck },
    { id: 'notifications', name: 'Notifications', icon: Bell },
    { id: 'pricing', name: 'Pricing Config', icon: Calculator },
  ];

  const fetchAllData = async () => {
    try {
      const [
        settingsRes,
        performanceRes,
        healthRes,
        configRes,
        metricsRes,
        logsRes,
        archiveStatsRes
      ] = await Promise.all([
        endpoints.settings.getAll(),
        endpoints.settings.getSystemPerformance(),
        endpoints.settings.getSystemHealth(),
        endpoints.settings.getSystemConfig(),
        endpoints.settings.getPerformanceMetrics(),
        endpoints.settings.getSystemLogs({ limit: 10 }),
        endpoints.settings.getArchiveStats()
      ]);

      setSettings(settingsRes.data);
      setSystemPerformance(performanceRes.data);
      setSystemHealth(healthRes.data);
      setSystemConfig(configRes.data);
      setPerformanceMetrics(metricsRes.data);
      setSystemLogs(logsRes.data.logs || []);
      setArchiveStats(archiveStatsRes.data);
      setLastUpdate(new Date());
    } catch (error) {
      toast.error('Failed to fetch system data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllData();
    
    // Set up real-time updates every 30 seconds
    intervalRef.current = setInterval(() => {
      fetchAllData();
    }, 30000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      await endpoints.settings.update(settings);
      toast.success('Settings saved successfully');
    } catch (error) {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (key, value) => {
    setSettings(prev => ({
      ...prev,
      [key]: value
    }));
  };

  const performMaintenance = async (action) => {
    try {
      const response = await endpoints.settings.performMaintenance(action);
      toast.success(response.data.message);
      fetchAllData(); // Refresh data after maintenance
    } catch (error) {
      toast.error('Maintenance action failed');
    }
  };

  const performArchive = async (type) => {
    try {
      setArchiving(true);
      const response = await endpoints.settings.performArchive(type);
      toast.success(response.data.message);
      fetchAllData(); // Refresh data after archiving
    } catch (error) {
      toast.error('Archive operation failed');
    } finally {
      setArchiving(false);
    }
  };

  const formatBytes = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const formatUptime = (seconds) => {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    return `${days}d ${hours}h ${minutes}m`;
  };

  if (loading && !settings.org_name) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Settings</h1>
          <p className="text-gray-600">Configure system settings and manage configurations</p>
        </div>
        {activeTab === 'system' && (
          <div className="flex items-center space-x-4">
            <div className="flex items-center">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
              <span className="text-sm text-gray-500">Live Updates</span>
            </div>
            {lastUpdate && (
              <span className="text-sm text-gray-500">
                Last updated: {lastUpdate.toLocaleTimeString()}
              </span>
            )}
            <button
              onClick={fetchAllData}
              className="btn btn-secondary flex items-center"
            >
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="btn btn-primary flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              {saving ? 'Saving...' : 'Save Settings'}
            </button>
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`
                  flex items-center py-4 px-1 border-b-2 font-medium text-sm transition-colors
                  ${activeTab === tab.id
                    ? 'border-primary text-primary'
                    : 'border-transparent text-textSecondary hover:text-text hover:border-border'
                  }
                `}
              >
                <Icon className="h-5 w-5 mr-2" />
                {tab.name}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Tab Content */}
      {activeTab === 'license' && <LicenseTracking />}
      {activeTab === 'tests' && <TestManagement />}
      {activeTab === 'notifications' && <Notifications />}
      {activeTab === 'pricing' && <Pricing />}
      
      {/* Network & Server Configuration Tab */}
      {activeTab === 'network' && (
        <div className="space-y-6">
          {/* Current Server Info */}
          <div className="bg-surface rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Network className="h-5 w-5 text-primary mr-2" />
              <h2 className="text-lg font-semibold text-text">Network Configuration</h2>
            </div>
            <p className="text-sm text-textSecondary mb-6">
              Configure the server IP address for API connections. The system can automatically discover the server on your local network.
            </p>
            
            {/* Current Server IP Display */}
            {getStoredServerIP() && (
              <div className="mb-6 p-4 bg-background rounded-lg border border-border">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-textSecondary mb-1">Current Server</p>
                    <p className="text-lg font-mono font-semibold text-text">
                      {getStoredServerIP()}:3003
                    </p>
                  </div>
                  <div className="flex items-center text-success">
                    <CheckCircle className="h-5 w-5 mr-2" />
                    <span className="text-sm">Connected</span>
                  </div>
                </div>
              </div>
            )}
            
            {/* Server Configuration Component */}
            <ServerConfig 
              onServerConfigured={(ip) => {
                toast.success(`Server configured to ${ip}`);
                // Refresh page data after server change
                setTimeout(() => {
                  window.location.reload();
                }, 1000);
              }} 
            />
          </div>

          {/* Network Information */}
          <div className="bg-surface rounded-lg shadow p-6">
            <div className="flex items-center mb-4">
              <Server className="h-5 w-5 text-primary mr-2" />
              <h2 className="text-lg font-semibold text-text">Network Information</h2>
            </div>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-4 bg-background rounded-lg border border-border">
                  <p className="text-xs text-textSecondary mb-1">Server Port</p>
                  <p className="text-lg font-mono font-semibold text-text">3003</p>
                </div>
                <div className="p-4 bg-background rounded-lg border border-border">
                  <p className="text-xs text-textSecondary mb-1">Admin App Port</p>
                  <p className="text-lg font-mono font-semibold text-text">3001</p>
                </div>
              </div>
              
              <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                <div className="flex items-start">
                  <AlertCircle className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-blue-900 mb-1">Dynamic IP Detection</h3>
                    <p className="text-xs text-blue-700">
                      The server IP is detected automatically when it changes. If you experience connection issues, 
                      use the "Auto-Discover Server" button above to scan your network and find the server.
                    </p>
                  </div>
                </div>
              </div>

              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start">
                  <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2 mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-yellow-900 mb-1">Environment Variables (Optional)</h3>
                    <p className="text-xs text-yellow-700 mb-2">
                      For development, you can set the VITE_SERVER_IP environment variable to specify the server IP:
                    </p>
                    <code className="text-xs bg-yellow-100 px-2 py-1 rounded block">
                      VITE_SERVER_IP=192.168.0.153
                    </code>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      
      {activeTab === 'system' && (
        <div className="space-y-6">

      {/* Settings Configuration - Moved to top */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* General Settings */}
        <div className="bg-surface rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <SettingsIcon className="h-5 w-5 text-gray-400 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">General Settings</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Organization Name
              </label>
              <input
                type="text"
                value={settings.org_name || ''}
                onChange={(e) => handleChange('org_name', e.target.value)}
                className="input"
                placeholder="Enter organization name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Timezone
              </label>
              <select
                value={settings.timezone || ''}
                onChange={(e) => handleChange('timezone', e.target.value)}
                className="input"
              >
                <option value="">Select timezone</option>
                <option value="Africa/Johannesburg">Africa/Johannesburg</option>
                <option value="UTC">UTC</option>
                <option value="America/New_York">America/New_York</option>
                <option value="Europe/London">Europe/London</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Max Upload Size (MB)
              </label>
              <input
                type="number"
                value={settings.max_upload_size || ''}
                onChange={(e) => handleChange('max_upload_size', e.target.value)}
                className="input"
                placeholder="10"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Session Timeout (minutes)
              </label>
              <input
                type="number"
                value={settings.session_timeout || ''}
                onChange={(e) => handleChange('session_timeout', e.target.value)}
                className="input"
                placeholder="30"
              />
            </div>
          </div>
        </div>

        {/* System Settings */}
        <div className="bg-surface rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <SettingsIcon className="h-5 w-5 text-gray-400 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">System Settings</h3>
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Maintenance Mode
                </label>
                <p className="text-sm text-gray-500">
                  Enable maintenance mode
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.maintenance_mode)}
                  onChange={(e) => handleChange('maintenance_mode', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Enable Notifications
                </label>
                <p className="text-sm text-gray-500">
                  Show system notifications
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.enable_notifications)}
                  onChange={(e) => handleChange('enable_notifications', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Enable Logging
                </label>
                <p className="text-sm text-gray-500">
                  Log system activities
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.enable_logging)}
                  onChange={(e) => handleChange('enable_logging', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Backup Frequency
              </label>
              <select
                value={settings.backup_frequency || 'daily'}
                onChange={(e) => handleChange('backup_frequency', e.target.value)}
                className="input"
              >
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </select>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-gray-700">
                  Manual Receipt Entry
                </label>
                <p className="text-sm text-gray-500">
                  Allow manual receipt number input
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(settings.manual_receipt_entry)}
                  onChange={(e) => handleChange('manual_receipt_entry', e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>
          </div>
        </div>

        {/* Theme Settings */}
        <div className="bg-surface rounded-lg shadow p-6">
          <div className="flex items-center mb-4">
            <Palette className="h-5 w-5 text-gray-400 mr-2" />
            <h3 className="text-lg font-medium text-gray-900">Theme Settings</h3>
          </div>
          
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Choose Theme
              </label>
              <div className="grid grid-cols-2 gap-3">
                {Object.keys(getAllThemes()).map((themeName) => {
                  const theme = getAllThemes()[themeName];
                  const isActive = currentTheme === themeName;
                  return (
                    <button
                      key={themeName}
                      onClick={() => changeTheme(themeName)}
                      className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                        isActive 
                          ? 'border-primary bg-primary text-white' 
                          : 'border-border hover:border-primary hover:bg-background'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        <div 
                          className="w-4 h-4 rounded-full border-2 border-white shadow-sm"
                          style={{ backgroundColor: theme.colors.primary }}
                        />
                        <div className="text-left">
                          <div className="font-medium text-sm">{theme.name}</div>
                          <div className="text-xs opacity-75">
                            {themeName === 'dark' ? 'Dark mode' : 
                             themeName === 'default' ? 'Light mode' : 
                             `${theme.name} theme`}
                          </div>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-border">
              <div className="text-sm text-gray-600">
                <strong>Current Theme:</strong> {getAllThemes()[currentTheme]?.name}
              </div>
              <div className="text-xs text-gray-500 mt-1">
                Theme changes are applied immediately and saved automatically.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* System Health Overview */}
      {systemHealth && systemHealth.checks && (
        <div className="bg-surface rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <Shield className="h-5 w-5 text-gray-400 mr-2" />
              System Health Status
            </h3>
            <StatusBadge status={systemHealth.status}>
              {systemHealth.status === 'healthy' ? 'All Systems OK' : 'Issues Detected'}
            </StatusBadge>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <HealthCheckCard
              title="Database"
              status={systemHealth.checks.database?.status}
              message={systemHealth.checks.database?.message}
              icon={Database}
            />
            <HealthCheckCard
              title="Memory"
              status={systemHealth.checks.memory?.status}
              message={systemHealth.checks.memory?.message}
              icon={HardDrive}
            />
            <HealthCheckCard
              title="CPU"
              status={systemHealth.checks.cpu?.status}
              message={systemHealth.checks.cpu?.message}
              icon={Cpu}
            />
            <HealthCheckCard
              title="Disk"
              status={systemHealth.checks.disk?.status}
              message={systemHealth.checks.disk?.message}
              icon={Server}
            />
          </div>
        </div>
      )}

      {/* Real-Time Performance Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="CPU Usage"
          value={systemPerformance?.cpu?.usage?.toFixed(1) || '--'}
          unit="%"
          icon={Cpu}
          color="bg-error"
          loading={!systemPerformance}
          subtitle={`${systemPerformance?.cpu?.cores || 0} cores`}
        />
        <MetricCard
          title="Memory Usage"
          value={systemPerformance?.memory?.percentage || '--'}
          unit="%"
          icon={HardDrive}
          color="bg-info"
          loading={!systemPerformance}
          subtitle={systemPerformance?.memory ? `${formatBytes(systemPerformance.memory.used)} / ${formatBytes(systemPerformance.memory.total)}` : ''}
        />
        <MetricCard
          title="System Uptime"
          value={systemPerformance?.system?.uptime ? formatUptime(systemPerformance.system.uptime) : '--'}
          icon={Clock}
          color="bg-success"
          loading={!systemPerformance}
          subtitle="Server running time"
        />
        <MetricCard
          title="Active Connections"
          value={performanceMetrics?.database?.activeConnections || '--'}
          icon={Network}
          color="bg-secondary"
          loading={!performanceMetrics}
          subtitle="Database connections"
        />
      </div>

      {/* Database Archive Management */}
      <div className="bg-surface rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-medium text-gray-900 flex items-center">
              <Archive className="h-5 w-5 text-gray-400 mr-2" />
              Database Archive Management
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Archive inactive learners and manage database storage
            </p>
          </div>
          <div className="flex items-center space-x-2">
            <AlertTriangle className="h-4 w-4 text-yellow-500" />
            <span className="text-sm text-gray-600">
              Next archive: {archiveStats?.nextArchiveDate ? new Date(archiveStats.nextArchiveDate).toLocaleDateString() : 'Not scheduled'}
            </span>
          </div>
        </div>

        {/* Archive Settings */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Archive Frequency
            </label>
            <select
              value={settings.archive_frequency || '3months'}
              onChange={(e) => handleChange('archive_frequency', e.target.value)}
              className="input w-full"
            >
              <option value="1month">Every Month</option>
              <option value="3months">Every 3 Months</option>
              <option value="6months">Every 6 Months</option>
              <option value="1year">Every Year</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Inactive Days Threshold
            </label>
            <input
              type="number"
              value={settings.archive_inactive_days || 10}
              onChange={(e) => handleChange('archive_inactive_days', e.target.value)}
              className="input w-full"
              placeholder="10"
            />
            <p className="text-xs text-gray-500 mt-1">
              Days after package expiry to consider learner inactive
            </p>
          </div>

          <div className="flex items-end">
            <button
              onClick={() => performMaintenance('update-archive-settings')}
              className="btn btn-primary w-full"
            >
              Update Archive Settings
            </button>
          </div>
        </div>

        {/* Archive Statistics */}
        {archiveStats && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
              <div className="flex items-center">
                <Users className="h-5 w-5 text-blue-600 mr-2" />
                <div>
                  <div className="text-sm font-medium text-blue-900">Active Learners</div>
                  <div className="text-2xl font-bold text-blue-600">{archiveStats.activeLearners}</div>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 p-4 rounded-lg border border-yellow-200">
              <div className="flex items-center">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mr-2" />
                <div>
                  <div className="text-sm font-medium text-yellow-900">Inactive Learners</div>
                  <div className="text-2xl font-bold text-yellow-600">{archiveStats.inactiveLearners}</div>
                </div>
              </div>
            </div>

            <div className="bg-green-50 p-4 rounded-lg border border-green-200">
              <div className="flex items-center">
                <Archive className="h-5 w-5 text-green-600 mr-2" />
                <div>
                  <div className="text-sm font-medium text-green-900">Archived Records</div>
                  <div className="text-2xl font-bold text-green-600">{archiveStats.archivedRecords}</div>
                </div>
              </div>
            </div>

            <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
              <div className="flex items-center">
                <Database className="h-5 w-5 text-purple-600 mr-2" />
                <div>
                  <div className="text-sm font-medium text-purple-900">Storage Saved</div>
                  <div className="text-2xl font-bold text-purple-600">{formatBytes(archiveStats.storageSaved)}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Archive Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <button
            onClick={() => performArchive('preview')}
            disabled={archiving}
            className="flex items-center justify-center p-4 border border-blue-200 rounded-lg hover:bg-blue-50 transition-colors bg-blue-50"
          >
            <Eye className="h-6 w-6 text-blue-600 mr-2" />
            <div className="text-left">
              <div className="text-sm font-medium text-blue-900">Preview Archive</div>
              <div className="text-xs text-blue-600">See what will be archived</div>
            </div>
          </button>

          <button
            onClick={() => performArchive('inactive-learners')}
            disabled={archiving}
            className="flex items-center justify-center p-4 border border-yellow-200 rounded-lg hover:bg-yellow-50 transition-colors bg-yellow-50"
          >
            <Archive className="h-6 w-6 text-yellow-600 mr-2" />
            <div className="text-left">
              <div className="text-sm font-medium text-yellow-900">Archive Inactive</div>
              <div className="text-xs text-yellow-600">Archive inactive learners</div>
            </div>
          </button>

          <button
            onClick={() => performArchive('old-records')}
            disabled={archiving}
            className="flex items-center justify-center p-4 border border-orange-200 rounded-lg hover:bg-orange-50 transition-colors bg-orange-50"
          >
            <FileText className="h-6 w-6 text-orange-600 mr-2" />
            <div className="text-left">
              <div className="text-sm font-medium text-orange-900">Archive Old Records</div>
              <div className="text-xs text-orange-600">Archive old progress records</div>
            </div>
          </button>

          <button
            onClick={() => performArchive('restore')}
            disabled={archiving}
            className="flex items-center justify-center p-4 border border-green-200 rounded-lg hover:bg-green-50 transition-colors bg-green-50"
          >
            <RotateCcw className="h-6 w-6 text-green-600 mr-2" />
            <div className="text-left">
              <div className="text-sm font-medium text-green-900">Restore Archive</div>
              <div className="text-xs text-green-600">Restore from archive</div>
            </div>
          </button>
        </div>

        {/* Archive Status */}
        {archiving && (
          <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-center">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
              <span className="text-sm text-blue-800">Processing archive operation...</span>
            </div>
          </div>
        )}
      </div>

      {/* System Information */}
      {systemConfig && systemConfig.node && systemConfig.server && (
        <div className="bg-surface rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
            <Server className="h-5 w-5 text-gray-400 mr-2" />
            System Information
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500">Node.js Version</div>
              <div className="text-lg font-semibold text-gray-900">{systemConfig.node?.version || '--'}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500">Platform</div>
              <div className="text-lg font-semibold text-gray-900">{systemConfig.server?.platform || '--'}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500">CPU Cores</div>
              <div className="text-lg font-semibold text-gray-900">{systemConfig.server?.cpus || '--'}</div>
            </div>
            <div className="bg-gray-50 p-4 rounded-lg">
              <div className="text-sm font-medium text-gray-500">Total Memory</div>
              <div className="text-lg font-semibold text-gray-900">{systemConfig.server?.totalMemory ? formatBytes(systemConfig.server.totalMemory) : '--'}</div>
            </div>
          </div>
        </div>
      )}

      {/* Recent System Logs */}
      <div className="bg-surface rounded-lg shadow p-6">
        <h3 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
          <FileText className="h-5 w-5 text-gray-400 mr-2" />
          Recent System Logs
        </h3>
        <div className="space-y-3 max-h-64 overflow-y-auto">
          {systemLogs.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No recent logs</p>
            </div>
          ) : (
            systemLogs.map((log, index) => (
              <div key={index} className="flex items-center space-x-3 p-3 bg-gray-50 rounded-lg">
                <div className={`w-2 h-2 rounded-full ${
                  log.level === 'error' ? 'bg-red-500' :
                  log.level === 'warn' ? 'bg-yellow-500' :
                  'bg-green-500'
                }`}></div>
                <div className="flex-1">
                  <p className="text-sm font-medium text-gray-900">{log.message}</p>
                  <p className="text-xs text-gray-500">{log.service} • {new Date(log.timestamp).toLocaleString()}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  log.level === 'error' ? 'bg-red-100 text-red-800' :
                  log.level === 'warn' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {log.level}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
        </div>
      )}
    </div>
  );
}
