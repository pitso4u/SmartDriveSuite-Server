import React, { useState, useEffect } from 'react';
import { Server, Search, Check, X, Loader, AlertCircle } from 'lucide-react';
import { 
  discoverServer, 
  testSpecificIP, 
  getStoredServerIP, 
  clearStoredServerIP 
} from '../utils/serverDiscovery';
import { getDeviceId, setDeviceId } from '../utils/deviceId';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function ServerConfig({ onServerConfigured }) {
  const [serverIP, setServerIP] = useState('');
  const [manualIP, setManualIP] = useState('');
  const [adminNumber, setAdminNumber] = useState('');
  const [isDiscovering, setIsDiscovering] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [discoveryProgress, setDiscoveryProgress] = useState(null);
  const [showManualEntry, setShowManualEntry] = useState(false);
  const [isCountingSessions, setIsCountingSessions] = useState(false);

  useEffect(() => {
    const storedIP = getStoredServerIP();
    if (storedIP) {
      setServerIP(storedIP);
      setManualIP(storedIP);
      // Auto-count admin sessions when server IP is available
      countAndAssignAdminNumber(storedIP);
    }
    
    // Get current device ID and extract admin number
    const currentDeviceId = getDeviceId();
    if (currentDeviceId) {
      // Support both "tablet admin X" and "admin X" formats
      const match = currentDeviceId.match(/(?:tablet\s+)?admin\s+(\d+)/i);
      if (match) {
        setAdminNumber(match[1]);
      }
    }
  }, []);

  const countAndAssignAdminNumber = async (ip) => {
    if (!ip) return;
    
    setIsCountingSessions(true);
    try {
      // Small delay to ensure server IP is stored and API is ready
      await new Promise(resolve => setTimeout(resolve, 500));
      
      // Fetch active sessions - API base URL is managed automatically via getAPIBaseURL()
      const response = await endpoints.dashboard.activeSessions();
      const sessions = response.data?.connections || [];
      
      // Count admin sessions (deviceId contains "admin")
      const adminSessions = sessions.filter(session => {
        const deviceId = session.deviceId || session.device_id || '';
        return deviceId.toLowerCase().includes('admin');
      });
      
      // Next admin number is count + 1
      const nextAdminNumber = adminSessions.length + 1;
      setAdminNumber(nextAdminNumber.toString());
      
      // Auto-assign device ID
      const deviceId = `admin ${nextAdminNumber}`;
      setDeviceId(deviceId);
      console.log(`Auto-assigned admin number ${nextAdminNumber} (${adminSessions.length} existing admin sessions)`);
    } catch (error) {
      console.error('Error counting admin sessions:', error);
      // Fallback: use existing device ID or default to 1
      const currentDeviceId = getDeviceId();
      const match = currentDeviceId?.match(/(?:tablet\s+)?admin\s+(\d+)/i);
      if (match) {
        setAdminNumber(match[1]);
      } else {
        setAdminNumber('1');
        setDeviceId('admin 1');
      }
    } finally {
      setIsCountingSessions(false);
    }
  };

  const handleAutoDiscover = async () => {
    setIsDiscovering(true);
    setDiscoveryProgress(null);
    
    try {
      const foundIP = await discoverServer((progress) => {
        setDiscoveryProgress(progress);
      });
      
      if (foundIP) {
        setServerIP(foundIP);
        setManualIP(foundIP);
        // Auto-count and assign admin number
        await countAndAssignAdminNumber(foundIP);
        toast.success(`Server found at ${foundIP}`, { duration: 3000 });
        if (onServerConfigured) {
          onServerConfigured(foundIP);
        }
      } else {
        toast.error('Server not found. Please enter IP manually.', { duration: 4000 });
        setShowManualEntry(true);
      }
    } catch (error) {
      console.error('Discovery error:', error);
      toast.error('Discovery failed. Please enter IP manually.');
      setShowManualEntry(true);
    } finally {
      setIsDiscovering(false);
      setDiscoveryProgress(null);
    }
  };

  const handleManualTest = async () => {
    if (!manualIP.trim()) {
      toast.error('Please enter an IP address');
      return;
    }

    // Validate IP format
    const ipPattern = /^(\d{1,3}\.){3}\d{1,3}$/;
    if (!ipPattern.test(manualIP)) {
      toast.error('Invalid IP address format');
      return;
    }

    setIsTesting(true);
    try {
      const isValid = await testSpecificIP(manualIP);
      if (isValid) {
        setServerIP(manualIP);
        // Auto-count and assign admin number
        await countAndAssignAdminNumber(manualIP);
        toast.success(`Successfully connected to ${manualIP}`, { duration: 3000 });
        setShowManualEntry(false);
        if (onServerConfigured) {
          onServerConfigured(manualIP);
        }
      } else {
        toast.error('Could not connect to server at this IP address');
      }
    } catch (error) {
      toast.error(error.message || 'Connection test failed');
    } finally {
      setIsTesting(false);
    }
  };


  const handleClearConfig = () => {
    clearStoredServerIP();
    setServerIP('');
    setManualIP('');
    toast.success('Server configuration cleared');
  };

  return (
    <div className="space-y-4">
      {/* Current Server Status */}
      {serverIP && !showManualEntry && (
        <div className="space-y-3">
          <div className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded-lg">
            <div className="flex items-center space-x-2">
              <Check className="h-5 w-5 text-green-600" />
              <div>
                <p className="text-sm font-medium text-green-900">
                  Connected to Server
                </p>
                <p className="text-xs text-green-700">{serverIP}:3003</p>
              </div>
            </div>
            <button
              onClick={() => setShowManualEntry(true)}
              className="text-xs text-green-700 hover:text-green-900 underline"
            >
              Change
            </button>
          </div>
          
          {/* Admin Number Display */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-gray-700">
              Admin Number
            </label>
            <div className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm">
              {isCountingSessions ? (
                <div className="flex items-center space-x-2">
                  <Loader className="h-4 w-4 animate-spin text-gray-500" />
                  <span className="text-gray-500">Counting admin sessions...</span>
                </div>
              ) : (
                <span className="text-gray-700">Admin {adminNumber || 'N/A'}</span>
              )}
            </div>
            <p className="text-xs text-gray-500">
              Automatically assigned based on active admin sessions. Current device ID: {getDeviceId()}
            </p>
          </div>
        </div>
      )}

      {/* Auto Discovery Section */}
      {(!serverIP || showManualEntry) && (
        <div className="space-y-3">
          <div className="flex items-start space-x-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <AlertCircle className="h-5 w-5 text-blue-600 mt-0.5" />
            <div className="flex-1">
              <p className="text-sm font-medium text-blue-900">
                Server IP Configuration
              </p>
              <p className="text-xs text-blue-700 mt-1">
                The server IP address can change. Use auto-discovery to find it automatically.
              </p>
            </div>
          </div>

          {/* Auto Discover Button */}
          <button
            onClick={handleAutoDiscover}
            disabled={isDiscovering}
            className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {isDiscovering ? (
              <>
                <Loader className="h-5 w-5 animate-spin" />
                <span>Discovering Server...</span>
              </>
            ) : (
              <>
                <Search className="h-5 w-5" />
                <span>Auto-Discover Server</span>
              </>
            )}
          </button>

          {/* Discovery Progress */}
          {discoveryProgress && !discoveryProgress.found && (
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-lg">
              <p className="text-xs text-gray-600">
                Testing: {discoveryProgress.current}
                {discoveryProgress.index && discoveryProgress.total && (
                  <span className="ml-2">
                    ({discoveryProgress.index}/{discoveryProgress.total})
                  </span>
                )}
              </p>
            </div>
          )}

          {/* Manual Entry */}
          <div className="relative">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-gray-300"></div>
            </div>
            <div className="relative flex justify-center text-sm">
              <span className="px-2 bg-gray-50 text-gray-500">Or enter manually</span>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Server IP Address
              </label>
              <div className="flex space-x-2">
                <input
                  type="text"
                  value={manualIP}
                  onChange={(e) => setManualIP(e.target.value)}
                  placeholder="192.168.0.153"
                  className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent text-sm"
                  onKeyPress={(e) => {
                    if (e.key === 'Enter') {
                      handleManualTest();
                    }
                  }}
                />
                <button
                  onClick={handleManualTest}
                  disabled={isTesting || !manualIP.trim()}
                  className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors text-sm"
                >
                  {isTesting ? (
                    <Loader className="h-5 w-5 animate-spin" />
                  ) : (
                    'Test'
                  )}
                </button>
              </div>
              <p className="text-xs text-gray-500">
                Enter the IP address of your server (e.g., 192.168.0.153)
              </p>
            </div>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-700">
                Admin Number
              </label>
              <div className="px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm">
                {isCountingSessions ? (
                  <div className="flex items-center space-x-2">
                    <Loader className="h-4 w-4 animate-spin text-gray-500" />
                    <span className="text-gray-500">Counting admin sessions...</span>
                  </div>
                ) : (
                  <span className="text-gray-700">Admin {adminNumber || 'Will be assigned after connection'}</span>
                )}
              </div>
              <p className="text-xs text-gray-500">
                Automatically assigned based on the number of active admin sessions. This will be saved as &quot;admin [number]&quot;
              </p>
            </div>
          </div>

          {/* Clear Configuration (if exists) */}
          {serverIP && (
            <button
              onClick={handleClearConfig}
              className="w-full text-sm text-red-600 hover:text-red-700 underline"
            >
              Clear Configuration
            </button>
          )}
        </div>
      )}
    </div>
  );
}


