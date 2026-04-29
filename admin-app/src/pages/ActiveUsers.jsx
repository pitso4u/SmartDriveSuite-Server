import React, { useState, useEffect } from 'react';
import { endpoints } from '../lib/api';
import { Users, Wifi, WifiOff, RefreshCw, Clock, Monitor, Eye } from 'lucide-react';
import toast from 'react-hot-toast';
import { Card, StatCard } from '../components/Card';
import { Button } from '../components/Button';
import { Badge } from '../components/Badge';
import { UserDetailModal } from '../components/UserDetailModal';

const ActiveUsers = () => {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [onlineCount, setOnlineCount] = useState(0);
  const [totalCount, setTotalCount] = useState(0);
  const [lastRefresh, setLastRefresh] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchActiveSessions = async () => {
    try {
      const response = await endpoints.sessions.getActive();
      if (response.data && response.data.success) {
        const data = response.data.data || [];
        setSessions(data);
        setOnlineCount(response.data.onlineCount || 0);
        setTotalCount(response.data.count || 0);
        setLastRefresh(new Date());
      } else {
        toast.error('Failed to fetch active sessions');
      }
    } catch (error) {
      console.error('Error fetching active sessions:', error);
      toast.error('Error loading active sessions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveSessions();
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(() => {
      fetchActiveSessions();
    }, 10000);

    return () => clearInterval(interval);
  }, []);

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return timestamp;
      return date.toLocaleString();
    } catch (error) {
      return timestamp;
    }
  };

  const formatRelativeTime = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return 'N/A';
      
      const diffMs = Date.now() - date.getTime();
      if (diffMs < 0) return 'Just now';
      
      const diffSeconds = Math.floor(diffMs / 1000);
      if (diffSeconds < 60) return `${diffSeconds}s ago`;
      
      const diffMinutes = Math.floor(diffSeconds / 60);
      if (diffMinutes < 60) return `${diffMinutes}m ago`;
      
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays}d ago`;
    } catch (error) {
      return 'N/A';
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-text">Active Users &amp; Devices</h1>
          <p className="text-textSecondary mt-1">
            Monitor connected users and their devices in real-time
          </p>
        </div>
        <Button
          onClick={fetchActiveSessions}
          disabled={loading}
          loading={loading}
          icon={RefreshCw}
        >
          Refresh
        </Button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <StatCard
          title="Online Users"
          value={onlineCount}
          icon={Wifi}
          color="green"
          loading={loading}
        />
        <StatCard
          title="Total Sessions"
          value={totalCount}
          icon={Users}
          color="blue"
          loading={loading}
        />
        <StatCard
          title="Last Refresh"
          value={lastRefresh ? formatRelativeTime(lastRefresh) : 'Never'}
          icon={Clock}
          color="purple"
          loading={loading}
        />
      </div>

      {/* Sessions Table */}
      <Card className="overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-border bg-background">
          <h2 className="text-lg font-semibold text-text">Active Sessions</h2>
          <p className="text-sm text-textSecondary mt-1">
            Click on any row to view detailed session information
          </p>
        </div>

        {loading ? (
          <div className="p-6">
            <div className="animate-pulse space-y-4">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="h-20 bg-border rounded"></div>
              ))}
            </div>
          </div>
        ) : sessions.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="h-12 w-12 text-textSecondary mx-auto mb-4" />
            <p className="text-textSecondary">No active sessions found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-border">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    User
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    Device ID
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    Login Time
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    Last Seen
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                    Status
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {sessions.map((session, index) => (
                  <tr
                    key={`${session.username}-${session.deviceId}-${index}`}
                    onClick={() => {
                      setSelectedSession(session);
                      setIsModalOpen(true);
                    }}
                    className={`hover:bg-border transition-colors cursor-pointer ${
                      session.isOnline ? 'bg-green-50 dark:bg-green-900/10' : 'bg-gray-50 dark:bg-gray-900/10'
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-text">{session.username}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-textSecondary font-mono">
                        {session.deviceId?.substring(0, 8)}...
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge 
                        variant={session.deviceType === 'admin' ? 'purple' : 'info'}
                        icon={Monitor}
                      >
                        {session.deviceType || 'client'}
                      </Badge>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-textSecondary">
                        {formatTimestamp(session.loginTime)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-textSecondary">
                        {formatRelativeTime(session.lastSeen)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Badge 
                        variant={session.isOnline ? 'online' : 'offline'}
                        icon={session.isOnline ? Wifi : WifiOff}
                      >
                        {session.isOnline ? 'Online' : 'Offline'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* User Detail Modal */}
      <UserDetailModal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setSelectedSession(null);
        }}
        session={selectedSession}
        onForceLogout={async () => {
          if (selectedSession) {
            try {
              await endpoints.sessions.logout(selectedSession.username, selectedSession.deviceId);
              toast.success('User logged out successfully');
              fetchActiveSessions();
              setIsModalOpen(false);
              setSelectedSession(null);
            } catch (error) {
              console.error('Error forcing logout:', error);
              toast.error('Failed to force logout');
            }
          }
        }}
      />
    </div>
  );
};

export default ActiveUsers;

