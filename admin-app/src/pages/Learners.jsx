import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Save, X, Users, GraduationCap, Car, Filter, RefreshCw, TrendingUp, AlertTriangle, QrCode } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';
import QRCodeDisplay from '../components/QRCodeDisplay';
import QRCodeModal from '../components/QRCodeModal';


export default function Learners() {
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLearner, setEditingLearner] = useState(null);
  const [instructors, setInstructors] = useState([]);
  const [packages, setPackages] = useState([]);
  const [stats, setStats] = useState(null);
  
  // Filter state
  const [statusFilter, setStatusFilter] = useState('All');
  const [packageFilter, setPackageFilter] = useState('All');
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  // QR Code modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedLearnerForQR, setSelectedLearnerForQR] = useState(null);
  
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    full_name: '',
    address: '',
    contact_number: '',
    email: '',
    id_number: '',
    package_type: '',
    status: 'Active'
  });

  useEffect(() => {
    fetchLearners();
    fetchInstructors();
    fetchPackages();
    fetchStats();
  }, []);

  useEffect(() => {
    fetchLearners();
  }, [statusFilter, packageFilter]);

  const fetchLearners = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = {};
      if (statusFilter !== 'All') {
        params.status = statusFilter;
      }
      if (packageFilter !== 'All') {
        params.package_type = packageFilter;
      }
      if (searchTerm) {
        params.search = searchTerm;
      }
      
      const response = await endpoints.learners.getAll(params);
      setLearners(response.data.data || response.data || []);
    } catch (error) {
      console.error('Error fetching learners:', error);
      toast.error('Failed to fetch learners');
    } finally {
      setLoading(false);
    }
  };

  const fetchInstructors = async () => {
    try {
      const response = await endpoints.instructors.getAll();
      setInstructors(response.data.data || response.data || []);
    } catch (error) {
      console.error('Error fetching instructors:', error);
    }
  };

  const fetchPackages = async () => {
    try {
      const response = await endpoints.packages.getAll();
      setPackages(response.data || []);
    } catch (error) {
      console.error('Error fetching packages:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await endpoints.learners.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleRefresh = () => {
    fetchLearners();
    fetchStats();
  };

  const handleCheckExpiry = async () => {
    try {
      const response = await endpoints.learners.checkExpiry();
      if (response.success) {
        toast.success(`Checked ${response.message.split(' ')[2]} learners. ${response.expired_count} were marked as expired.`);
        fetchLearners();
        fetchStats();
      } else {
        toast.error('Failed to check expiry');
      }
    } catch (error) {
      console.error('Error checking expiry:', error);
      toast.error('Error checking expiry');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this learner?')) {
      try {
        await endpoints.learners.delete(id);
        toast.success('Learner deleted successfully');
        fetchLearners();
      } catch (error) {
        toast.error('Failed to delete learner');
      }
    }
  };

  const handleShowQRCode = async (learner) => {
    // The password is not part of the learner list response, so it is fetched
    // for this one learner only, when the QR code is actually requested.
    try {
      const response = await endpoints.learners.getCredentials(learner.learner_id);
      const credentials = response.data?.data;

      if (!credentials?.password) {
        toast.error('No password is set for this learner');
        return;
      }

      setSelectedLearnerForQR({
        learner_id: credentials.learner_id,
        username: credentials.username,
        password: credentials.password,
        full_name: credentials.full_name
      });
      setQrModalOpen(true);
    } catch (error) {
      console.error('Error fetching learner credentials:', error);
      toast.error('Could not load the learner credentials');
    }
  };

  const handleCloseQRModal = () => {
    setQrModalOpen(false);
    setSelectedLearnerForQR(null);
  };

  const handleAddNew = () => {
    setEditingLearner(null);
    setFormData({
      username: '',
      password: '',
      full_name: '',
      address: '',
      contact_number: '',
      email: '',
      id_number: '',
      package_type: '',
      status: 'Active'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (learner) => {
    setEditingLearner(learner);
    setFormData({
      username: learner.username || '',
      password: '',
      full_name: learner.full_name || '',
      address: learner.address || '',
      contact_number: learner.contact_number || '',
      email: learner.email || '',
      id_number: learner.id_number || '',
      package_type: learner.package_type || '',
      status: learner.status || 'Active'
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    try {
      if (editingLearner) {
        // Update existing learner
        await endpoints.learners.update(editingLearner.learner_id, formData);
        toast.success('Learner updated successfully');
      } else {
        // Create new learner
        await endpoints.learners.create(formData);
        toast.success('Learner created successfully');
      }
      
      setIsModalOpen(false);
      fetchLearners();
    } catch (error) {
      toast.error(editingLearner ? 'Failed to update learner' : 'Failed to create learner');
    }
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const filteredLearners = learners.filter(learner =>
    learner.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    learner.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    learner.id_number?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Learners</h1>
          <p className="text-gray-600">Manage learner accounts and information</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="btn btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Learner
        </button>
      </div>

      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search learners by name, email, or ID number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          <div className="w-48">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="Expired">Expired</option>
            </select>
          </div>
          <div className="w-48">
            <select
              value={packageFilter}
              onChange={(e) => setPackageFilter(e.target.value)}
              className="input"
            >
              <option value="All">All Packages</option>
              {packages.map((pkg) => (
                <option key={pkg.id} value={pkg.name}>
                  {pkg.name}
                </option>
              ))}
            </select>
          </div>
          <button
            onClick={handleRefresh}
            className="btn btn-secondary flex items-center"
            title="Refresh data"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <button
            onClick={handleCheckExpiry}
            className="btn btn-warning flex items-center"
            title="Check for expired learners"
          >
            <AlertTriangle className="h-4 w-4 mr-2" />
            Check Expiry
          </button>
        </div>
      </div>

      {/* Statistics Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <Users className="h-8 w-8 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Total Learners</p>
                <p className="text-2xl font-semibold text-gray-900">{stats.total || learners.length}</p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <TrendingUp className="h-8 w-8 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Active Learners</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {learners.filter(l => l.status === 'Active').length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <AlertTriangle className="h-8 w-8 text-yellow-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Expired</p>
                <p className="text-2xl font-semibold text-gray-900">
                  {learners.filter(l => l.status === 'Expired' || l.status === 'Inactive').length}
                </p>
              </div>
            </div>
          </div>
          
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center">
              <div className="flex-shrink-0">
                <GraduationCap className="h-8 w-8 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-500">Packages</p>
                <p className="text-2xl font-semibold text-gray-900">{packages.length}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="bg-white rounded-lg shadow overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Name
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  ID Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Email
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Package Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Registration Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Expiry Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLearners.length === 0 ? (
                <tr>
                  <td colSpan="9" className="px-6 py-12 text-center">
                    <div className="flex flex-col items-center">
                      <Users className="h-12 w-12 text-gray-400 mb-4" />
                      <h3 className="text-lg font-medium text-gray-900 mb-2">No learners found</h3>
                      <p className="text-gray-500 mb-4">
                        {searchTerm || statusFilter !== 'All' || packageFilter !== 'All' 
                          ? 'Try adjusting your search criteria or filters.'
                          : 'Get started by adding your first learner.'
                        }
                      </p>
                      {!searchTerm && statusFilter === 'All' && packageFilter === 'All' && (
                        <button
                          onClick={handleAddNew}
                          className="btn btn-primary flex items-center"
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          Add First Learner
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                filteredLearners.map((learner) => (
                <tr key={learner.learner_id} className={`hover:bg-gray-50 ${learner.status === 'Expired' || learner.status === 'Inactive' ? 'bg-red-50' : 'bg-white'}`}>
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleEdit(learner)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit learner"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleShowQRCode(learner)}
                        className="text-blue-600 hover:text-blue-900"
                        title="Show QR code"
                      >
                        <QrCode className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(learner.learner_id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete learner"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-gray-300 flex items-center justify-center">
                          <span className="text-sm font-medium text-gray-700">
                            {learner.full_name?.charAt(0) || 'L'}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-gray-900">
                          {learner.full_name}
                        </div>
                        <div className="text-sm text-gray-500">
                          {learner.username}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {learner.id_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {learner.email}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {learner.contact_number}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {learner.package_type}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {learner.registration_date ? new Date(learner.registration_date).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    {learner.expiry_info ? (
                      <div className="flex flex-col">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          learner.expiry_info.isExpired 
                            ? 'bg-red-100 text-red-800' 
                            : learner.expiry_info.daysRemaining <= 3
                            ? 'bg-yellow-100 text-yellow-800'
                            : 'bg-green-100 text-green-800'
                        }`}>
                          {learner.expiry_info.isExpired ? 'Expired' : `${learner.expiry_info.daysRemaining} days left`}
                        </span>
                        {learner.expiry_info.expiryDate && (
                          <span className="text-xs text-gray-500 mt-1">
                            Expires: {new Date(learner.expiry_info.expiryDate).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className="text-gray-500">No package</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                      learner.status === 'Active' 
                        ? 'bg-green-100 text-green-800' 
                        : learner.status === 'Expired' || learner.status === 'Inactive'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {learner.status}
                    </span>
                  </td>
                </tr>
              )))
              }
            </tbody>
          </table>
        </div>
        
        {/* Table Footer */}
        {filteredLearners.length > 0 && (
          <div className="bg-gray-50 px-6 py-3 border-t border-gray-200">
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-700">
                Showing <span className="font-medium">{filteredLearners.length}</span> of{' '}
                <span className="font-medium">{learners.length}</span> learners
              </p>
              <div className="flex items-center space-x-2 text-sm text-gray-500">
                <span>Filters: </span>
                {statusFilter !== 'All' && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    Status: {statusFilter}
                  </span>
                )}
                {packageFilter !== 'All' && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
                    Package: {packageFilter}
                  </span>
                )}
                {searchTerm && (
                  <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-purple-100 text-purple-800">
                    Search: "{searchTerm}"
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingLearner ? 'Edit Learner' : 'Add New Learner'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Basic Information */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Username *
              </label>
              <input
                type="text"
                name="username"
                value={formData.username}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter username"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Password {!editingLearner && '*'}
              </label>
              <input
                type="password"
                name="password"
                value={formData.password}
                onChange={handleInputChange}
                required={!editingLearner}
                className="input"
                placeholder={editingLearner ? "Leave blank to keep current" : "Enter password"}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                name="full_name"
                value={formData.full_name}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter full name"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                ID Number
              </label>
              <input
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleInputChange}
                className="input"
                placeholder="Enter ID number"
              />
            </div>

            {/* Contact Information */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email *
              </label>
              <input
                type="email"
                name="email"
                value={formData.email}
                onChange={handleInputChange}
                required
                className="input"
                placeholder="Enter email"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Contact Number
              </label>
              <input
                type="tel"
                name="contact_number"
                value={formData.contact_number}
                onChange={handleInputChange}
                className="input"
                placeholder="Enter contact number"
              />
            </div>


            {/* Package Information */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Package Type
              </label>
              <select
                name="package_type"
                value={formData.package_type}
                onChange={handleInputChange}
                className="input"
              >
                <option value="">Select package type</option>
                {packages.map((pkg) => (
                  <option key={pkg.id} value={pkg.name}>
                    {pkg.name} ({pkg.duration_days} days, {pkg.total_tests} tests)
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                name="status"
                value={formData.status}
                onChange={handleInputChange}
                className="input"
              >
                <option value="Active">Active</option>
                <option value="Inactive">Inactive</option>
                <option value="Expired">Expired</option>
              </select>
            </div>

          </div>

          {/* Address and Notes - Full Width */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Address
            </label>
            <textarea
              name="address"
              value={formData.address}
              onChange={handleInputChange}
              rows={3}
              className="input"
              placeholder="Enter address"
            />
          </div>


          <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="btn btn-secondary"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary flex items-center"
            >
              <Save className="h-4 w-4 mr-2" />
              {editingLearner ? 'Update Learner' : 'Create Learner'}
            </button>
          </div>
        </form>
      </Modal>

      {/* QR Code Modal */}
      <QRCodeModal
        isOpen={qrModalOpen}
        onClose={handleCloseQRModal}
        username={selectedLearnerForQR?.username}
        password={selectedLearnerForQR?.password}
        learnerName={selectedLearnerForQR?.full_name}
      />
    </div>
  );
}
