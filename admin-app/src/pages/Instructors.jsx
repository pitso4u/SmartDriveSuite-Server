import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Save, User, Mail, Phone, Calendar, Award, Clock, Filter, Download, RefreshCw } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import Modal from '../components/Modal';

export default function Instructors() {
  const [instructors, setInstructors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingInstructor, setEditingInstructor] = useState(null);
  const [selectedInstructors, setSelectedInstructors] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [stats, setStats] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    contact_number: '',
    specialization: '',
    license_code: '',
    specializations: [],
    experience_years: '',
    hire_date: '',
    status: 'Active'
  });
  const [licenseHierarchy, setLicenseHierarchy] = useState({
    'Code 8': {
      label: 'Code 8 - Light Motor Vehicles',
      canTrain: ['Code 8'],
      description: 'Cars, motorcycles, and light commercial vehicles'
    },
    'Code 10': {
      label: 'Code 10 - Heavy Motor Vehicles',
      canTrain: ['Code 8', 'Code 10'],
      description: 'Buses, trucks, and heavy commercial vehicles'
    },
    'Code 14': {
      label: 'Code 14 - Extra Heavy Motor Vehicles',
      canTrain: ['Code 8', 'Code 10', 'Code 14'],
      description: 'Articulated vehicles, road trains, and extra heavy commercial vehicles'
    }
  });

  useEffect(() => {
    fetchInstructors();
    fetchStats();
    fetchLicenseHierarchy();
  }, []);

  const fetchLicenseHierarchy = async () => {
    try {
      const response = await endpoints.instructors.getLicenseHierarchy();
      setLicenseHierarchy(response.data.data);
    } catch (error) {
      console.error('Error fetching license hierarchy:', error);
      // Fallback to default hierarchy if API fails
      setLicenseHierarchy({
        'Code 8': {
          label: 'Code 8 - Light Motor Vehicles',
          canTrain: ['Code 8'],
          description: 'Cars, motorcycles, and light commercial vehicles'
        },
        'Code 10': {
          label: 'Code 10 - Heavy Motor Vehicles',
          canTrain: ['Code 8', 'Code 10'],
          description: 'Buses, trucks, and heavy commercial vehicles'
        },
        'Code 14': {
          label: 'Code 14 - Extra Heavy Motor Vehicles',
          canTrain: ['Code 8', 'Code 10', 'Code 14'],
          description: 'Articulated vehicles, road trains, and extra heavy commercial vehicles'
        }
      });
    }
  };

  const fetchInstructors = async () => {
    try {
      setLoading(true);
      const response = await endpoints.instructors.getAll();
      setInstructors(response.data.data || response.data || []);
    } catch (error) {
      console.error('Error fetching instructors:', error);
      toast.error('Failed to fetch instructors');
    } finally {
      setLoading(false);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await endpoints.instructors.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
      // Don't show toast for stats error as it's not critical
    }
  };

  const handleRefresh = () => {
    fetchInstructors();
    fetchStats();
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this instructor?')) {
      try {
        await endpoints.instructors.delete(id);
        toast.success('Instructor deleted successfully');
        fetchInstructors();
        fetchStats();
      } catch (error) {
        console.error('Error deleting instructor:', error);
        const message = error.response?.data?.message || 'Failed to delete instructor';
        toast.error(message);
      }
    }
  };

  const handleBulkDelete = async () => {
    if (selectedInstructors.length === 0) {
      toast.error('Please select instructors to delete');
      return;
    }
    
    if (window.confirm(`Are you sure you want to delete ${selectedInstructors.length} instructor(s)?`)) {
      try {
        setIsSubmitting(true);
        // Delete instructors one by one to handle individual errors
        const deletePromises = selectedInstructors.map(id => endpoints.instructors.delete(id));
        await Promise.all(deletePromises);
        toast.success(`${selectedInstructors.length} instructor(s) deleted successfully`);
        setSelectedInstructors([]);
        fetchInstructors();
        fetchStats();
      } catch (error) {
        console.error('Error bulk deleting instructors:', error);
        toast.error('Some instructors could not be deleted. Please check for dependencies.');
      } finally {
        setIsSubmitting(false);
      }
    }
  };

  const handleBulkStatusUpdate = async (newStatus) => {
    if (selectedInstructors.length === 0) {
      toast.error('Please select instructors to update');
      return;
    }
    
    try {
      setIsSubmitting(true);
      await endpoints.instructors.bulkUpdateStatus(selectedInstructors, newStatus);
      toast.success(`${selectedInstructors.length} instructor(s) updated to ${newStatus}`);
      setSelectedInstructors([]);
      fetchInstructors();
      fetchStats();
    } catch (error) {
      console.error('Error bulk updating status:', error);
      const message = error.response?.data?.message || 'Failed to update instructor status';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddNew = () => {
    setEditingInstructor(null);
    setFormData({
      name: '',
      email: '',
      contact_number: '',
      specialization: '',
      license_code: '',
      specializations: [],
      experience_years: '',
      hire_date: '',
      status: 'Active' // Default status since status column doesn't exist in database
    });
    setIsModalOpen(true);
  };

  const handleEdit = (instructor) => {
    setEditingInstructor(instructor);
    setFormData({
      name: instructor.name || instructor.instructor_name || '',
      email: instructor.email || '',
      contact_number: instructor.contact_number || '',
      specialization: instructor.specialization || '',
      license_code: instructor.license_code || '',
      specializations: instructor.specializations || [],
      experience_years: instructor.experience_years || '',
      hire_date: instructor.hire_date ? instructor.hire_date.split('T')[0] : '',
      status: 'Active' // Default status since status column doesn't exist in database
    });
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Frontend validation
    if (!formData.name.trim()) {
      toast.error('Instructor name is required');
      return;
    }
    
    if (!formData.email.trim()) {
      toast.error('Email is required');
      return;
    }
    
    if (formData.name && formData.name.length > 100) {
      toast.error('Instructor name must be 100 characters or less');
      return;
    }
    
    if (formData.contact_number && formData.contact_number.length > 20) {
      toast.error('Contact number must be 20 characters or less');
      return;
    }
    
    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      toast.error('Please enter a valid email address');
      return;
    }

    // License code and specializations validation
    if (!formData.license_code) {
      toast.error('Please select a license code');
      return;
    }

    if (!formData.specializations || formData.specializations.length === 0) {
      toast.error('Please select at least one vehicle code specialization');
      return;
    }
    
    try {
      setIsSubmitting(true);
      
      if (editingInstructor) {
        // Update existing instructor
        await endpoints.instructors.update(editingInstructor.instructor_id || editingInstructor.id, formData);
        toast.success('Instructor updated successfully');
      } else {
        // Create new instructor
        await endpoints.instructors.create(formData);
        toast.success('Instructor created successfully');
      }
      
      setIsModalOpen(false);
      fetchInstructors();
      fetchStats();
    } catch (error) {
      console.error('Error submitting instructor:', error);
      if (error.response?.data?.message) {
        toast.error(error.response.data.message);
      } else {
        toast.error(editingInstructor ? 'Failed to update instructor' : 'Failed to create instructor');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'license_code') {
      // Auto-populate specializations based on license hierarchy
      const allowedSpecializations = getValidSpecializations(value);
      setFormData(prev => ({
        ...prev,
        [name]: value,
        specializations: allowedSpecializations
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleSpecializationChange = (vehicleCode, isChecked) => {
    setFormData(prev => {
      let newSpecializations;
      if (isChecked) {
        newSpecializations = [...prev.specializations, vehicleCode];
      } else {
        newSpecializations = prev.specializations.filter(code => code !== vehicleCode);
      }
      return {
        ...prev,
        specializations: newSpecializations
      };
    });
  };

  const getValidSpecializations = (licenseCode) => {
    if (!licenseHierarchy || !licenseCode) return [];
    const hierarchy = licenseHierarchy[licenseCode];
    return hierarchy ? hierarchy.canTrain : [];
  };

  const handleSelectInstructor = (instructorId) => {
    setSelectedInstructors(prev => 
      prev.includes(instructorId) 
        ? prev.filter(id => id !== instructorId)
        : [...prev, instructorId]
    );
  };

  const handleSelectAll = () => {
    if (selectedInstructors.length === filteredInstructors.length) {
      setSelectedInstructors([]);
    } else {
      setSelectedInstructors(filteredInstructors.map(instructor => instructor.instructor_id));
    }
  };

  const filteredInstructors = instructors.filter(instructor => {
    const matchesSearch = (instructor.name || instructor.instructor_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (instructor.email || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
                         (instructor.specialization || '').toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'All' || statusFilter === 'Active'; // All instructors are considered Active
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status) => {
    // Since status column doesn't exist, all instructors are considered Active
    return 'bg-green-100 text-green-800';
  };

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
          <h1 className="text-2xl font-bold text-gray-900">Instructors</h1>
          <p className="text-gray-600">Manage instructor accounts and information</p>
        </div>
        <button 
          onClick={handleAddNew}
          className="btn btn-primary flex items-center"
        >
          <Plus className="h-4 w-4 mr-2" />
          Add Instructor
        </button>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-primary rounded-lg neon-glow-soft">
              <User className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Total</p>
              <p className="text-2xl font-bold text-text">
                {stats?.total || instructors.length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-success rounded-lg neon-glow-soft">
              <Award className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Active</p>
              <p className="text-2xl font-bold text-text">
                {stats?.active || instructors.length}
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-warning rounded-lg neon-glow-soft">
              <Clock className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">On Leave</p>
              <p className="text-2xl font-bold text-text">
                0
              </p>
            </div>
          </div>
        </div>
        
        <div className="bg-surface rounded-lg shadow p-4 neon-glow-soft hover:neon-glow hover:scale-105 transition-all duration-300 neon-border">
          <div className="flex items-center">
            <div className="p-2 bg-error rounded-lg neon-glow-soft">
              <User className="h-6 w-6 text-white" />
            </div>
            <div className="ml-4">
              <p className="text-sm font-medium text-textSecondary">Inactive</p>
              <p className="text-2xl font-bold text-text">
                0
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
              <input
                type="text"
                placeholder="Search instructors by name, email, or specialization..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="input pl-10"
              />
            </div>
          </div>
          
          <div className="flex gap-2">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input"
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Inactive">Inactive</option>
              <option value="On Leave">On Leave</option>
            </select>
            
            <button
              onClick={handleRefresh}
              className="btn btn-secondary flex items-center"
              disabled={loading}
            >
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>
        
        {/* Bulk Actions */}
        {selectedInstructors.length > 0 && (
          <div className="mt-4 p-4 bg-primary-50 border border-primary-200 rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium text-primary-700">
                {selectedInstructors.length} instructor(s) selected
              </span>
              <div className="flex gap-2">
                <select
                  onChange={(e) => {
                    if (e.target.value) {
                      handleBulkStatusUpdate(e.target.value);
                      e.target.value = '';
                    }
                  }}
                  className="input text-sm"
                  disabled={isSubmitting}
                >
                  <option value="">Change Status</option>
                  <option value="Active">Set to Active</option>
                  <option value="Inactive">Set to Inactive</option>
                  <option value="On Leave">Set to On Leave</option>
                </select>
                <button
                  onClick={handleBulkDelete}
                  className="btn btn-error text-sm"
                  disabled={isSubmitting}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  Delete Selected
                </button>
                <button
                  onClick={() => setSelectedInstructors([])}
                  className="btn btn-secondary text-sm"
                >
                  Clear Selection
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="bg-surface rounded-lg shadow overflow-hidden neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-border">
            <thead className="bg-background">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Actions
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  <input
                    type="checkbox"
                    checked={selectedInstructors.length === filteredInstructors.length && filteredInstructors.length > 0}
                    onChange={handleSelectAll}
                    className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Instructor
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Contact Info
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Specialization
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Experience
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="bg-surface divide-y divide-border">
              {filteredInstructors.map((instructor) => (
                <tr key={instructor.instructor_id} className="hover:bg-background hover:neon-glow-soft transition-all duration-200">
                  <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <div className="flex space-x-2">
                      <button 
                        onClick={() => handleEdit(instructor)}
                        className="text-primary-600 hover:text-primary-900"
                        title="Edit instructor"
                      >
                        <Edit className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleDelete(instructor.instructor_id)}
                        className="text-red-600 hover:text-red-900"
                        title="Delete instructor"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <input
                      type="checkbox"
                      checked={selectedInstructors.includes(instructor.instructor_id)}
                      onChange={() => handleSelectInstructor(instructor.instructor_id)}
                      className="rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                    />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="flex items-center">
                      <div className="flex-shrink-0 h-10 w-10">
                        <div className="h-10 w-10 rounded-full bg-secondary flex items-center justify-center neon-glow-soft">
                          <span className="text-sm font-medium text-white">
                            {(instructor.name || instructor.instructor_name || 'I').charAt(0)}
                          </span>
                        </div>
                      </div>
                      <div className="ml-4">
                        <div className="text-sm font-medium text-text">
                          {instructor.name || instructor.instructor_name}
                        </div>
                        <div className="text-sm text-textSecondary">
                          ID: {instructor.instructor_id}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-text">
                      <div className="flex items-center mb-1">
                        <Mail className="h-3 w-3 mr-1 text-textSecondary" />
                        {instructor.email}
                      </div>
                      {instructor.contact_number && (
                        <div className="flex items-center">
                          <Phone className="h-3 w-3 mr-1 text-textSecondary" />
                          {instructor.contact_number}
                        </div>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    {instructor.specialization || 'General Driving'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                    <div className="flex items-center">
                      <Clock className="h-3 w-3 mr-1 text-textSecondary" />
                      {instructor.experience_years ? `${instructor.experience_years} years` : 'Not specified'}
                    </div>
                    {instructor.hire_date && (
                      <div className="text-xs text-textSecondary mt-1">
                        Hired: {new Date(instructor.hire_date).toLocaleDateString()}
                      </div>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor('Active')}`}>
                      Active
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        
        {filteredInstructors.length === 0 && (
          <div className="text-center py-8">
            <User className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">No instructors found</h3>
            <p className="mt-1 text-sm text-gray-500">
              {searchTerm ? 'Try adjusting your search terms.' : 'Get started by creating a new instructor.'}
            </p>
          </div>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingInstructor ? 'Edit Instructor' : 'Add New Instructor'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Full Name *
              </label>
              <input
                type="text"
                name="name"
                value={formData.name}
                onChange={handleInputChange}
                required
                maxLength={100}
                className="input"
                placeholder="Enter full name"
              />
            </div>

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
                placeholder="Enter email address"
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
                maxLength={20}
                className="input"
                placeholder="Enter contact number"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                License Code *
              </label>
              <select
                name="license_code"
                value={formData.license_code}
                onChange={handleInputChange}
                required
                className="input"
              >
                <option value="">Select License Code</option>
                {licenseHierarchy && Object.entries(licenseHierarchy).map(([code, info]) => (
                  <option key={code} value={code}>
                    {info.label}
                  </option>
                ))}
              </select>
              {formData.license_code && licenseHierarchy && (
                <p className="text-xs text-gray-500 mt-1">
                  {licenseHierarchy[formData.license_code]?.description}
                </p>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Specialization
              </label>
              <input
                type="text"
                name="specialization"
                value={formData.specialization}
                onChange={handleInputChange}
                className="input"
                placeholder="e.g., General Driving, Heavy Vehicles"
              />
            </div>
          </div>

          {/* Vehicle Code Specializations */}
          {formData.license_code && (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-gray-700">
                Vehicle Codes Licensed to Train *
              </label>
              <p className="text-xs text-gray-500">
                Select all vehicle codes this instructor is qualified to train learners for:
              </p>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {getValidSpecializations(formData.license_code).map(vehicleCode => (
                  <div key={vehicleCode} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={`specialization-${vehicleCode}`}
                      checked={formData.specializations.includes(vehicleCode)}
                      onChange={(e) => handleSpecializationChange(vehicleCode, e.target.checked)}
                      className="h-4 w-4 text-primary focus:ring-primary border-gray-300 rounded"
                    />
                    <label htmlFor={`specialization-${vehicleCode}`} className="text-sm text-gray-700">
                      {vehicleCode}
                      {licenseHierarchy && licenseHierarchy[vehicleCode] && (
                        <span className="block text-xs text-gray-500">
                          {licenseHierarchy[vehicleCode].description}
                        </span>
                      )}
                    </label>
                  </div>
                ))}
              </div>
              {formData.specializations.length === 0 && (
                <p className="text-xs text-red-500">Please select at least one vehicle code specialization.</p>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Experience (Years)
              </label>
              <input
                type="number"
                name="experience_years"
                value={formData.experience_years}
                onChange={handleInputChange}
                className="input"
                placeholder="Enter years of experience"
                min="0"
                max="50"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Hire Date
              </label>
              <input
                type="date"
                name="hire_date"
                value={formData.hire_date}
                onChange={handleInputChange}
                className="input"
              />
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
                <option value="On Leave">On Leave</option>
              </select>
            </div>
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
              disabled={isSubmitting}
            >
              <Save className={`h-4 w-4 mr-2 ${isSubmitting ? 'animate-pulse' : ''}`} />
              {isSubmitting ? 'Saving...' : (editingInstructor ? 'Update Instructor' : 'Create Instructor')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
