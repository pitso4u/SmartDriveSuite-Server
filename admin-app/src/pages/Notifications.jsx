import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Bell, 
  Mail,
  MessageSquare,
  Phone,
  Send,
  AlertCircle,
  CheckCircle,
  Clock,
  User
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingNotification, setEditingNotification] = useState(null);
  const [formData, setFormData] = useState({
    learner_id: '',
    notification_type: 'General',
    method: 'Email',
    subject: '',
    message: ''
  });

  useEffect(() => {
    fetchNotifications();
  }, []);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const response = await endpoints.notifications.getAll();
      setNotifications(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error('Failed to fetch notifications');
      console.error('Error fetching notifications:', error);
      setNotifications([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      const notificationData = {
        ...formData,
        sent_date: new Date().toISOString(),
        status: 'Pending',
        sent_by: 'Admin' // This should come from the logged-in user
      };

      if (editingNotification) {
        await endpoints.notifications.update(editingNotification.notification_id, notificationData);
        toast.success('Notification updated successfully');
      } else {
        await endpoints.notifications.create(notificationData);
        toast.success('Notification created successfully');
      }
      setShowForm(false);
      setEditingNotification(null);
      resetForm();
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to save notification');
      console.error('Error saving notification:', error);
    }
  };

  const handleEdit = (notification) => {
    setEditingNotification(notification);
    setFormData({
      learner_id: notification.learner_id,
      notification_type: notification.notification_type,
      method: notification.method,
      subject: notification.subject || '',
      message: notification.message
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this notification?')) {
      try {
        await endpoints.notifications.delete(id);
        toast.success('Notification deleted successfully');
        fetchNotifications();
      } catch (error) {
        toast.error('Failed to delete notification');
        console.error('Error deleting notification:', error);
      }
    }
  };

  const handleSend = async (id) => {
    try {
      await endpoints.notifications.send({ notification_id: id });
      toast.success('Notification sent successfully');
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to send notification');
      console.error('Error sending notification:', error);
    }
  };

  const handleRetry = async (id) => {
    try {
      await endpoints.notifications.retry(id);
      toast.success('Notification retry initiated');
      fetchNotifications();
    } catch (error) {
      toast.error('Failed to retry notification');
      console.error('Error retrying notification:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      learner_id: '',
      notification_type: 'General',
      method: 'Email',
      subject: '',
      message: ''
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Sent':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Failed':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'Pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getMethodIcon = (method) => {
    switch (method) {
      case 'Email':
        return <Mail className="h-4 w-4" />;
      case 'WhatsApp':
        return <MessageSquare className="h-4 w-4" />;
      case 'SMS':
        return <Phone className="h-4 w-4" />;
      default:
        return <Bell className="h-4 w-4" />;
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleString();
  };

  const filteredNotifications = Array.isArray(notifications) ? notifications.filter(notification =>
    notification.learner_id?.toString().includes(searchTerm) ||
    notification.subject?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    notification.notification_type?.toLowerCase().includes(searchTerm.toLowerCase())
  ) : [];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-text">Notifications</h1>
          <p className="text-textSecondary">Manage communication with learners</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Send Notification
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder="Search by learner ID, subject, or type..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Notification Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingNotification ? 'Edit Notification' : 'Send New Notification'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Learner ID *
                </label>
                <input
                  type="number"
                  required
                  value={formData.learner_id}
                  onChange={(e) => setFormData({ ...formData, learner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Type *
                  </label>
                  <select
                    required
                    value={formData.notification_type}
                    onChange={(e) => setFormData({ ...formData, notification_type: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Schedule Change">Schedule Change</option>
                    <option value="Payment Reminder">Payment Reminder</option>
                    <option value="LL Expiry">LL Expiry</option>
                    <option value="Test Booking">Test Booking</option>
                    <option value="General">General</option>
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Method *
                  </label>
                  <select
                    required
                    value={formData.method}
                    onChange={(e) => setFormData({ ...formData, method: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="Email">Email</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="SMS">SMS</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Subject
                </label>
                <input
                  type="text"
                  value={formData.subject}
                  onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Message *
                </label>
                <textarea
                  required
                  rows={4}
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingNotification ? 'Update' : 'Send'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingNotification(null);
                    resetForm();
                  }}
                  className="flex-1 bg-gray-500 text-white py-2 px-4 rounded-lg hover:bg-gray-600 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Notifications List */}
      <div className="space-y-4">
        {filteredNotifications.map((notification) => (
          <div key={notification.notification_id} className="bg-surface border border-border rounded-lg p-6">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                {getMethodIcon(notification.method)}
                <div>
                  <h3 className="font-semibold text-text">
                    {notification.subject || `${notification.notification_type} Notification`}
                  </h3>
                  <p className="text-sm text-textSecondary">
                    Learner #{notification.learner_id} • {notification.notification_type}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {getStatusIcon(notification.status)}
                <span className="text-sm text-textSecondary">{notification.status}</span>
              </div>
            </div>

            <div className="mb-4">
              <p className="text-text">{notification.message}</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-4 text-sm">
              <div>
                <p className="text-textSecondary">Method:</p>
                <p className="text-text">{notification.method}</p>
              </div>
              <div>
                <p className="text-textSecondary">Sent Date:</p>
                <p className="text-text">{formatDate(notification.sent_date)}</p>
              </div>
              <div>
                <p className="text-textSecondary">Sent By:</p>
                <p className="text-text">{notification.sent_by}</p>
              </div>
              <div>
                <p className="text-textSecondary">Type:</p>
                <p className="text-text">{notification.notification_type}</p>
              </div>
            </div>

            {notification.error_message && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
                <div className="flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-red-600" />
                  <span className="text-sm font-medium text-red-800">
                    Error: {notification.error_message}
                  </span>
                </div>
              </div>
            )}

            <div className="flex gap-2">
              {notification.status === 'Pending' && (
                <button
                  onClick={() => handleSend(notification.notification_id)}
                  className="flex items-center gap-1 bg-green-500 text-white py-2 px-3 rounded hover:bg-green-600 transition-colors text-sm"
                >
                  <Send className="h-3 w-3" />
                  Send Now
                </button>
              )}
              {notification.status === 'Failed' && (
                <button
                  onClick={() => handleRetry(notification.notification_id)}
                  className="flex items-center gap-1 bg-yellow-500 text-white py-2 px-3 rounded hover:bg-yellow-600 transition-colors text-sm"
                >
                  <Send className="h-3 w-3" />
                  Retry
                </button>
              )}
              <button
                onClick={() => handleEdit(notification)}
                className="flex items-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
              >
                <Edit className="h-3 w-3" />
                Edit
              </button>
              <button
                onClick={() => handleDelete(notification.notification_id)}
                className="flex items-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
              >
                <Trash2 className="h-3 w-3" />
                Delete
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredNotifications.length === 0 && (
        <div className="text-center py-12">
          <Bell className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No notifications found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by sending your first notification'}
          </p>
        </div>
      )}
    </div>
  );
}
