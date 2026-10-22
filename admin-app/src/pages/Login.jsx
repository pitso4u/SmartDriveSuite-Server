import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Eye, EyeOff, Server } from 'lucide-react';
import { endpoints, refreshAPIInstance, setAuthToken, getAuthToken } from '../lib/api';
import toast from 'react-hot-toast';
import ServerConfig from '../components/ServerConfig';
import { getStoredServerIP } from '../utils/serverDiscovery';
import { getDeviceId } from '../utils/deviceId';
import { Button } from '../components/Button';
import { Card } from '../components/Card';

export default function Login() {
  const [credentials, setCredentials] = useState({
    username: '',
    password: ''
  });
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [serverConfigured, setServerConfigured] = useState(!!getStoredServerIP());
  const navigate = useNavigate();

  // Check if already authenticated and redirect
  React.useEffect(() => {
    if (localStorage.getItem('adminAuthenticated') === 'true' && getAuthToken()) {
      navigate('/', { replace: true });
    }
  }, [navigate]);

  const handleServerConfigured = (ip) => {
    setServerConfigured(true);
    // Refresh the API instance with the new server IP
    refreshAPIInstance();
    toast.success('Server configured successfully!');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Check if server is configured
    if (!serverConfigured || !getStoredServerIP()) {
      toast.error('Please configure the server IP address first');
      return;
    }

    setLoading(true);

    try {
      // Ensure API instance is using the latest server IP
      refreshAPIInstance();
      
      // Get or generate device ID
      const deviceId = getDeviceId();
      const loginData = {
        ...credentials,
        deviceId: deviceId
      };
      
      // Try axios first, fallback to fetch if needed
      let response;
      try {
        response = await endpoints.auth.login(loginData);
      } catch (axiosError) {
        // If it's a 401, check the error response data
        if (axiosError.response?.status === 401) {
          const errorData = axiosError.response?.data || {};
          
          // Check if the error response has the success/authenticated fields
          if (errorData.success === true && errorData.authenticated === true) {
            // Actually a success response with wrong status code
            response = { data: errorData, status: 200 };
          } else {
            // Real failure - show error message
            const errorMessage = errorData.message || 'Invalid username or password';
            toast.error(errorMessage);
            setLoading(false);
            return;
          }
        } else {
          // Fallback to fetch API with dynamic server URL
          
          try {
            const serverIP = getStoredServerIP();
            const apiURL = serverIP 
              ? `http://${serverIP}:3003/api/auth/login`
              : '/api/auth/login';
            
            const fetchResponse = await fetch(apiURL, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(loginData)
            });
            
            if (!fetchResponse.ok) {
              throw new Error(`HTTP error! status: ${fetchResponse.status}`);
            }
            
            const fetchData = await fetchResponse.json();
            response = { data: fetchData, status: fetchResponse.status };
          } catch (fetchError) {
            console.error('Fetch API failed:', fetchError.message || fetchError);
            throw new Error(`Login failed: ${fetchError.message || 'Unable to connect to server'}`);
          }
        }
      }
      
      // Safety check - ensure we have a valid response
      if (!response || !response.data) {
        console.error('No valid response received from server');
        toast.error('Invalid response from server. Please try again.');
        return;
      }
      
      // Handle simplified authentication response
      // Check both direct response.data and nested structure (axios wraps in data)
      const responseData = response.data?.data || response.data;
      
      // Safety check - ensure we have valid response data
      if (!responseData) {
        console.error('No response data received');
        toast.error('Invalid response from server. Please try again.');
        return;
      }
      
      const isSuccess = responseData?.success === true;
      const isAuthenticated = responseData?.authenticated === true;
      
      if (isSuccess && isAuthenticated) {
        // The server issues a session token that every admin-facing request
        // must carry as `Authorization: Bearer <token>`. Store it before
        // anything else, otherwise the dashboard requests will be rejected.
        const token = responseData?.token || response.data?.token;
        if (!token) {
          console.error('Login succeeded but no session token was issued');
          toast.error('Login failed - please try again');
          return;
        }
        setAuthToken(token);

        // Store simple authentication flag alongside the token
        const userData = responseData?.user || response.data?.user;

        // Explicitly set and verify localStorage
        try {
          localStorage.setItem('adminAuthenticated', 'true');
          if (userData) {
            localStorage.setItem('adminUser', JSON.stringify(userData));
          }
          
          // Verify storage was successful
          const storedAuth = localStorage.getItem('adminAuthenticated');
          if (storedAuth !== 'true') {
            console.error('ERROR: localStorage not saved properly!');
            toast.error('Authentication failed - please try again');
            return;
          }
          
          toast.success('Login successful! Redirecting...');
          
          // Give a brief moment for localStorage to persist, then reload to dashboard
          // Reload ensures fresh auth state is read by App.jsx
          setTimeout(() => {
            window.location.href = '/';
          }, 200);
        } catch (storageError) {
          console.error('Error storing authentication:', storageError);
          toast.error('Failed to save authentication - please try again');
        }
      } else {
        // Login failed - extract error message
        const errorMessage = responseData?.message || response.data?.message || response.data?.data?.message || 'Login failed. Please check your credentials.';
        console.error('Login failed:', errorMessage);
        // Drop any token left over from an earlier attempt.
        setAuthToken(null);
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error('Login error:', error);
      const errorMessage = error.message || 'Login failed. Please check your credentials.';
      toast.error(`Connection error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-primary-50 dark:to-primary-900/20 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {/* Header */}
        <div className="text-center">
          <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-primary-100 dark:bg-primary-900 shadow-lg">
            <Lock className="h-8 w-8 text-primary-600 dark:text-primary-400" />
          </div>
          <h2 className="mt-6 text-center text-3xl font-extrabold text-text">
            Server Admin Login
          </h2>
          <p className="mt-2 text-center text-sm text-textSecondary">
            Sign in to access the admin dashboard
          </p>
        </div>

        {/* Server Configuration */}
        <Card className="border-l-4 border-l-blue-500">
          <div className="flex items-center gap-3 mb-4">
            <Server className="h-5 w-5 text-blue-500" />
            <h3 className="text-sm font-semibold text-text">Server Configuration</h3>
          </div>
          <ServerConfig onServerConfigured={handleServerConfigured} />
        </Card>

        {/* Login Form - Only show when server is configured */}
        {serverConfigured && (
          <Card>
            <form className="space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="username" className="block text-sm font-medium text-text mb-2">
                    Username
                  </label>
                  <input
                    id="username"
                    name="username"
                    type="text"
                    required
                    className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-background text-text placeholder-textSecondary transition-all"
                    placeholder="Enter your username"
                    value={credentials.username}
                    onChange={(e) => setCredentials({ ...credentials, username: e.target.value })}
                  />
                </div>
                <div className="relative">
                  <label htmlFor="password" className="block text-sm font-medium text-text mb-2">
                    Password
                  </label>
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    className="w-full px-4 py-3 border border-border rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-transparent bg-background text-text placeholder-textSecondary transition-all pr-12"
                    placeholder="Enter your password"
                    value={credentials.password}
                    onChange={(e) => setCredentials({ ...credentials, password: e.target.value })}
                  />
                  <button
                    type="button"
                    className="absolute right-3 top-10 p-1 text-textSecondary hover:text-text transition-colors"
                    onClick={() => setShowPassword(!showPassword)}
                  >
                    {showPassword ? (
                      <EyeOff className="h-5 w-5" />
                    ) : (
                      <Eye className="h-5 w-5" />
                    )}
                  </button>
                </div>
              </div>

              <div>
                <Button
                  type="submit"
                  disabled={loading}
                  loading={loading}
                  className="w-full"
                  size="lg"
                >
                  Sign in
                </Button>
              </div>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
