import React from 'react';
import { X, User, Monitor, Clock, Wifi, WifiOff, LogOut } from 'lucide-react';
import { Button } from './Button';
import { Badge } from './Badge';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

/**
 * Modal component for displaying user session details
 */
export const UserDetailModal = ({ session, isOpen, onClose, onForceLogout }) => {
  if (!isOpen || !session) return null;

  const formatTimestamp = (timestamp) => {
    if (!timestamp) return 'N/A';
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return timestamp;
      return date.toLocaleString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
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
      if (diffSeconds < 60) return `${diffSeconds} second${diffSeconds !== 1 ? 's' : ''} ago`;
      
      const diffMinutes = Math.floor(diffSeconds / 60);
      if (diffMinutes < 60) return `${diffMinutes} minute${diffMinutes !== 1 ? 's' : ''} ago`;
      
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return `${diffHours} hour${diffHours !== 1 ? 's' : ''} ago`;
      
      const diffDays = Math.floor(diffHours / 24);
      return `${diffDays} day${diffDays !== 1 ? 's' : ''} ago`;
    } catch (error) {
      return 'N/A';
    }
  };

  const handleForceLogout = async () => {
    try {
      await endpoints.sessions.logout(session.username, session.deviceId);
      toast.success(`User ${session.username} has been logged out`);
      if (onForceLogout) {
        onForceLogout();
      }
      onClose();
    } catch (error) {
      console.error('Error forcing logout:', error);
      toast.error('Failed to force logout');
    }
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      {/* Backdrop */}
      <div 
        className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal */}
      <div className="flex min-h-full items-center justify-center p-4">
        <div className="relative bg-surface rounded-lg shadow-xl max-w-lg w-full border border-border">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-border">
            <h2 className="text-2xl font-bold text-text">User Session Details</h2>
            <button
              onClick={onClose}
              className="text-textSecondary hover:text-text transition-colors"
            >
              <X className="h-6 w-6" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6 space-y-6">
            {/* User Info */}
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="p-3 bg-primary-100 dark:bg-primary-900 rounded-full">
                  <User className="h-6 w-6 text-primary-600 dark:text-primary-400" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-text">{session.username}</h3>
                  <Badge variant={session.isOnline ? 'online' : 'offline'} className="mt-1">
                    {session.isOnline ? 'Online' : 'Offline'}
                  </Badge>
                </div>
              </div>

              {/* Device Info */}
              <div className="bg-background rounded-lg p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <Monitor className="h-5 w-5 text-textSecondary" />
                  <div>
                    <p className="text-sm text-textSecondary">Device Type</p>
                    <Badge variant={session.deviceType === 'admin' ? 'purple' : 'info'}>
                      {session.deviceType || 'client'}
                    </Badge>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-textSecondary mb-1">Device ID</p>
                  <p className="text-sm font-mono text-text bg-background p-2 rounded border border-border">
                    {session.deviceId}
                  </p>
                </div>
              </div>

              {/* Timestamps */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-background rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Clock className="h-5 w-5 text-textSecondary" />
                    <p className="text-sm font-medium text-textSecondary">Login Time</p>
                  </div>
                  <p className="text-sm text-text">{formatTimestamp(session.loginTime)}</p>
                  <p className="text-xs text-textSecondary mt-1">
                    {formatRelativeTime(session.loginTime)}
                  </p>
                </div>

                <div className="bg-background rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    {session.isOnline ? (
                      <Wifi className="h-5 w-5 text-green-500" />
                    ) : (
                      <WifiOff className="h-5 w-5 text-gray-500" />
                    )}
                    <p className="text-sm font-medium text-textSecondary">Last Seen</p>
                  </div>
                  <p className="text-sm text-text">{formatTimestamp(session.lastSeen)}</p>
                  <p className="text-xs text-textSecondary mt-1">
                    {formatRelativeTime(session.lastSeen)}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 p-6 border-t border-border bg-background rounded-b-lg">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
            {session.isOnline && (
              <Button 
                variant="danger" 
                icon={LogOut}
                onClick={handleForceLogout}
              >
                Force Logout
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default UserDetailModal;

