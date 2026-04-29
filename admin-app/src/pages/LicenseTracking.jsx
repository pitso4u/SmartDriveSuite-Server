import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  GraduationCap, 
  AlertTriangle,
  CheckCircle,
  XCircle,
  Calendar,
  Clock,
  User
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function LicenseTracking() {
  const [licenses, setLicenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingLicense, setEditingLicense] = useState(null);
  const [formData, setFormData] = useState({
    learner_id: '',
    learners_license_number: '',
    learners_license_expiry: ''
  });

  useEffect(() => {
    fetchLicenses();
  }, []);

  const fetchLicenses = async () => {
    try {
      setLoading(true);
      const response = await endpoints.learnersLicenseInfo.getAll();
      setLicenses(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error('Failed to fetch license information');
      console.error('Error fetching licenses:', error);
      setLicenses([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingLicense) {
        await endpoints.learnersLicenseInfo.update(editingLicense.ll_info_id, formData);
        toast.success('License information updated successfully');
      } else {
        await endpoints.learnersLicenseInfo.create(formData);
        toast.success('License information created successfully');
      }
      setShowForm(false);
      setEditingLicense(null);
      setFormData({
        learner_id: '',
        learners_license_number: '',
        learners_license_expiry: ''
      });
      fetchLicenses();
    } catch (error) {
      toast.error('Failed to save license information');
      console.error('Error saving license:', error);
    }
  };

  const handleEdit = (license) => {
    setEditingLicense(license);
    setFormData({
      learner_id: license.learner_id,
      learners_license_number: license.learners_license_number || '',
      learners_license_expiry: license.learners_license_expiry || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this license information?')) {
      try {
        await endpoints.learnersLicenseInfo.delete(id);
        toast.success('License information deleted successfully');
        fetchLicenses();
      } catch (error) {
        toast.error('Failed to delete license information');
        console.error('Error deleting license:', error);
      }
    }
  };

  const getExpiryStatus = (license) => {
    if (!license.learners_license_expiry) {
      return { status: 'unknown', color: 'text-gray-600', icon: <Clock className="h-4 w-4" /> };
    }

    const today = new Date();
    const expiryDate = new Date(license.learners_license_expiry);
    const daysUntilExpiry = Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24));

    if (daysUntilExpiry < 0) {
      return { status: 'expired', color: 'text-red-600', icon: <XCircle className="h-4 w-4" /> };
    } else if (daysUntilExpiry <= 30) {
      return { status: 'expiring', color: 'text-yellow-600', icon: <AlertTriangle className="h-4 w-4" /> };
    } else {
      return { status: 'valid', color: 'text-green-600', icon: <CheckCircle className="h-4 w-4" /> };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  };

  const filteredLicenses = Array.isArray(licenses) ? licenses.filter(license =>
    license.learner_id?.toString().includes(searchTerm) ||
    license.learners_license_number?.toLowerCase().includes(searchTerm.toLowerCase())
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
          <h1 className="text-2xl font-bold text-text">Learners License Tracking</h1>
          <p className="text-textSecondary">Track and manage learners license expiry dates</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add License Info
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder="Search by learner ID or license number..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* License Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingLicense ? 'Edit License Information' : 'Add License Information'}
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

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  License Number
                </label>
                <input
                  type="text"
                  value={formData.learners_license_number}
                  onChange={(e) => setFormData({ ...formData, learners_license_number: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Expiry Date
                </label>
                <input
                  type="date"
                  value={formData.learners_license_expiry}
                  onChange={(e) => setFormData({ ...formData, learners_license_expiry: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingLicense ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingLicense(null);
                    setFormData({
                      learner_id: '',
                      learners_license_number: '',
                      learners_license_expiry: ''
                    });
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

      {/* Licenses Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLicenses.map((license) => {
          const expiryStatus = getExpiryStatus(license);
          const today = new Date();
          const expiryDate = license.learners_license_expiry ? new Date(license.learners_license_expiry) : null;
          const daysUntilExpiry = expiryDate ? Math.ceil((expiryDate - today) / (1000 * 60 * 60 * 24)) : null;
          
          return (
            <div key={license.ll_info_id} className="bg-surface border border-border rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <GraduationCap className="h-6 w-6 text-primary" />
                  <div>
                    <h3 className="font-semibold text-text">Learner #{license.learner_id}</h3>
                    <p className="text-sm text-textSecondary">
                      {license.learners_license_number || 'No license number'}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {expiryStatus.icon}
                  <span className={`text-sm font-medium ${expiryStatus.color}`}>
                    {expiryStatus.status}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">License Number:</span>
                  <span className="text-text font-mono">
                    {license.learners_license_number || 'Not set'}
                  </span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Expiry Date:</span>
                  <span className="text-text">{formatDate(license.learners_license_expiry)}</span>
                </div>
                {daysUntilExpiry !== null && (
                  <div className="flex justify-between text-sm">
                    <span className="text-textSecondary">Days Until Expiry:</span>
                    <span className={`font-medium ${
                      daysUntilExpiry < 0 ? 'text-red-600' :
                      daysUntilExpiry <= 30 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {daysUntilExpiry < 0 ? `${Math.abs(daysUntilExpiry)} days overdue` :
                       daysUntilExpiry === 0 ? 'Expires today' :
                       `${daysUntilExpiry} days`}
                    </span>
                  </div>
                )}
              </div>

              {expiryStatus.status === 'expired' && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-600" />
                    <span className="text-sm font-medium text-red-800">
                      License has expired! Learner needs to renew.
                    </span>
                  </div>
                </div>
              )}

              {expiryStatus.status === 'expiring' && (
                <div className="mb-4 p-3 bg-yellow-50 border border-yellow-200 rounded">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-yellow-600" />
                    <span className="text-sm font-medium text-yellow-800">
                      License expires soon! Consider sending reminder.
                    </span>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(license)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(license.ll_info_id)}
                  className="flex-1 flex items-center justify-center gap-1 bg-red-500 text-white py-2 px-3 rounded hover:bg-red-600 transition-colors text-sm"
                >
                  <Trash2 className="h-3 w-3" />
                  Delete
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredLicenses.length === 0 && (
        <div className="text-center py-12">
          <GraduationCap className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No license information found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by adding license information for learners'}
          </p>
        </div>
      )}
    </div>
  );
}
