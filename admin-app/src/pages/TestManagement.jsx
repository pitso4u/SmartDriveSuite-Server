import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  ClipboardCheck, 
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  User,
  Car,
  AlertTriangle,
  ThumbsUp,
  ThumbsDown
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function TestManagement() {
  const [testBookings, setTestBookings] = useState([]);
  const [options, setOptions] = useState({ learners: [], vehicles: [], instructors: [] });
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingTest, setEditingTest] = useState(null);
  const [formData, setFormData] = useState({
    enrollment_id: '',
    learner_id: '',
    test_type: 'Learners Test',
    test_date: '',
    test_time: '',
    traffic_department: '',
    vehicle_id: '',
    instructor_id: '',
    test_hire_required: false,
    test_hire_cost: 0,
    attempt_number: 1
  });

  useEffect(() => {
    fetchTestBookings();
    fetchOptions();
  }, []);

  const fetchOptions = async () => {
    try {
      const response = await endpoints.testBookings.getOptions();
      const data = response.data?.data || {};
      setOptions({
        learners: Array.isArray(data.learners) ? data.learners : [],
        vehicles: Array.isArray(data.vehicles) ? data.vehicles : [],
        instructors: Array.isArray(data.instructors) ? data.instructors : []
      });
    } catch (error) {
      console.error('Error fetching test booking options:', error);
    }
  };

  const fetchTestBookings = async () => {
    try {
      setLoading(true);
      const response = await endpoints.testBookings.getAll();
      // The route responds with { success, data: [...] }.
      const bookings = response.data?.data || response.data || [];
      setTestBookings(Array.isArray(bookings) ? bookings : []);
    } catch (error) {
      toast.error('Failed to fetch test bookings');
      console.error('Error fetching test bookings:', error);
      setTestBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingTest) {
        await endpoints.testBookings.update(editingTest.test_id, formData);
        toast.success('Test booking updated successfully');
      } else {
        await endpoints.testBookings.create(formData);
        toast.success('Test booking created successfully');
      }
      setShowForm(false);
      setEditingTest(null);
      resetForm();
      fetchTestBookings();
    } catch (error) {
      toast.error('Failed to save test booking');
      console.error('Error saving test booking:', error);
    }
  };

  const handleEdit = (test) => {
    setEditingTest(test);
    setFormData({
      enrollment_id: test.enrollment_id,
      // The id columns come back as numbers from the database but the select
      // elements hold strings, so they are normalised to strings here.
      learner_id: test.learner_id != null ? String(test.learner_id) : '',
      test_type: test.test_type,
      test_date: test.test_date || '',
      test_time: test.test_time || '',
      traffic_department: test.traffic_department || '',
      vehicle_id: test.vehicle_id != null ? String(test.vehicle_id) : '',
      instructor_id: test.instructor_id != null ? String(test.instructor_id) : '',
      test_hire_required: test.test_hire_required || false,
      test_hire_cost: test.test_hire_cost || 0,
      attempt_number: test.attempt_number || 1
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this test booking?')) {
      try {
        await endpoints.testBookings.delete(id);
        toast.success('Test booking deleted successfully');
        fetchTestBookings();
      } catch (error) {
        toast.error('Failed to delete test booking');
        console.error('Error deleting test booking:', error);
      }
    }
  };

  const handleApprove = async (id) => {
    try {
      await endpoints.testBookings.approve(id, { approved: true });
      toast.success('Test booking approved');
      fetchTestBookings();
    } catch (error) {
      toast.error('Failed to approve test booking');
      console.error('Error approving test booking:', error);
    }
  };

  const handleUpdateResult = async (id, result) => {
    try {
      await endpoints.testBookings.updateResult(id, { 
        result, 
        result_date: new Date().toISOString().split('T')[0] 
      });
      toast.success(`Test result updated to ${result}`);
      fetchTestBookings();
    } catch (error) {
      toast.error('Failed to update test result');
      console.error('Error updating test result:', error);
    }
  };

  const resetForm = () => {
    setFormData({
      enrollment_id: '',
      learner_id: '',
      test_type: 'Learners Test',
      test_date: '',
      test_time: '',
      traffic_department: '',
      vehicle_id: '',
      instructor_id: '',
      test_hire_required: false,
      test_hire_cost: 0,
      attempt_number: 1
    });
  };

  const getStatusIcon = (status) => {
    switch (status) {
      case 'Pending':
        return <Clock className="h-4 w-4 text-yellow-500" />;
      case 'Pass':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'Fail':
        return <XCircle className="h-4 w-4 text-red-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getApprovalStatus = (test) => {
    if (!test.instructor_approved) {
      return { status: 'pending', color: 'text-yellow-600', icon: <AlertTriangle className="h-4 w-4" /> };
    } else {
      return { status: 'approved', color: 'text-green-600', icon: <CheckCircle className="h-4 w-4" /> };
    }
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    // The route returns a plain YYYY-MM-DD string. Parse it as a local date so
    // that it is not shifted by the UTC conversion of new Date('YYYY-MM-DD').
    const [year, month, day] = dateString.split('-').map(Number);
    if (!year || !month || !day) return dateString;
    return new Date(year, month - 1, day).toLocaleDateString();
  };

  const formatTime = (timeString) => {
    if (!timeString) return 'Not set';
    return timeString;
  };

  // The booking rows already carry the joined learner/instructor/vehicle names,
  // so no client-side lookup table is needed.
  const getLearnerName = (test) => {
    if (!test?.learner_name) return 'Not assigned';
    return test.learner_name;
  };

  const getVehicleName = (test) => {
    if (!test?.registration_number) return 'Not assigned';
    return test.registration_number;
  };

  const getInstructorName = (test) => {
    if (!test?.instructor_name) return 'Not assigned';
    return test.instructor_name;
  };

  const filteredTests = Array.isArray(testBookings) ? testBookings.filter(test => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return true;

    return (
      test.learner_id?.toString().includes(term) ||
      test.learner_name?.toLowerCase().includes(term) ||
      test.test_type?.toLowerCase().includes(term) ||
      test.traffic_department?.toLowerCase().includes(term) ||
      test.instructor_name?.toLowerCase().includes(term) ||
      test.registration_number?.toLowerCase().includes(term)
    );
  }) : [];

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
          <h1 className="text-2xl font-bold text-text">Test Management</h1>
          <p className="text-textSecondary">Manage test bookings and results</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Book Test
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder="Search by learner ID, test type, or traffic department..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Test Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingTest ? 'Edit Test Booking' : 'Book New Test'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Learner *
                </label>
                <select
                  required
                  value={formData.learner_id}
                  onChange={(e) => setFormData({ ...formData, learner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="">Select a learner...</option>
                  {options.learners.map((learner) => (
                    <option key={learner.learner_id} value={learner.learner_id}>
                      {learner.full_name} ({learner.id_number || 'No ID'})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Test Type *
                </label>
                <select
                  required
                  value={formData.test_type}
                  onChange={(e) => setFormData({ ...formData, test_type: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                >
                  <option value="Learners Test">Learners Test</option>
                  <option value="Driving Test">Driving Test</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Test Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.test_date}
                    onChange={(e) => setFormData({ ...formData, test_date: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Test Time</label>
                  <input
                    type="time"
                    value={formData.test_time}
                    onChange={(e) => setFormData({ ...formData, test_time: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Traffic Department
                </label>
                <input
                  type="text"
                  value={formData.traffic_department}
                  onChange={(e) => setFormData({ ...formData, traffic_department: e.target.value })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Vehicle</label>
                  <select
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select vehicle...</option>
                    {options.vehicles.map((vehicle) => (
                      <option key={vehicle.vehicle_id} value={vehicle.vehicle_id}>
                        {vehicle.registration_number}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Instructor</label>
                  <select
                    value={formData.instructor_id}
                    onChange={(e) => setFormData({ ...formData, instructor_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select instructor...</option>
                    {options.instructors.map((instructor) => (
                      <option key={instructor.instructor_id} value={instructor.instructor_id}>
                        {instructor.instructor_name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="test_hire_required"
                  checked={formData.test_hire_required}
                  onChange={(e) => setFormData({ ...formData, test_hire_required: e.target.checked })}
                  className="rounded border-border"
                />
                <label htmlFor="test_hire_required" className="text-sm font-medium text-text">
                  Test hire required
                </label>
              </div>

              {formData.test_hire_required && (
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Test Hire Cost
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.test_hire_cost}
                    onChange={(e) => setFormData({ ...formData, test_hire_cost: parseFloat(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Attempt Number
                </label>
                <input
                  type="number"
                  min="1"
                  value={formData.attempt_number}
                  onChange={(e) => setFormData({ ...formData, attempt_number: parseInt(e.target.value) })}
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingTest ? 'Update' : 'Book Test'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingTest(null);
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

      {/* Test Bookings Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTests.map((test) => {
          const approvalStatus = getApprovalStatus(test);
          
          return (
            <div key={test.test_id} className="bg-surface border border-border rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <ClipboardCheck className="h-6 w-6 text-primary" />
                  <div>
                    <h3 className="font-semibold text-text">Test #{test.test_id}</h3>
                    <p className="text-sm text-textSecondary">{test.test_type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {getStatusIcon(test.result)}
                  <span className="text-sm text-textSecondary">{test.result}</span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Learner:</span>
                  <span className="text-text">{getLearnerName(test)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Vehicle:</span>
                  <span className="text-text">{getVehicleName(test)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Instructor:</span>
                  <span className="text-text">{getInstructorName(test)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Test Date:</span>
                  <span className="text-text">{formatDate(test.test_date)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Test Time:</span>
                  <span className="text-text">{formatTime(test.test_time)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Attempt:</span>
                  <span className="text-text">#{test.attempt_number}</span>
                </div>
                {test.traffic_department && (
                  <div className="flex justify-between text-sm">
                    <span className="text-textSecondary">Traffic Dept:</span>
                    <span className="text-text">{test.traffic_department}</span>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between mb-4 p-2 bg-background rounded">
                <div className="flex items-center gap-2">
                  {approvalStatus.icon}
                  <span className={`text-sm font-medium ${approvalStatus.color}`}>
                    {approvalStatus.status === 'pending' ? 'Pending Approval' : 'Approved'}
                  </span>
                </div>
                {test.test_hire_required && (
                  <div className="flex items-center gap-1">
                    <Car className="h-4 w-4 text-textSecondary" />
                    <span className="text-sm text-textSecondary">R{test.test_hire_cost}</span>
                  </div>
                )}
              </div>

              {test.result === 'Pending' && test.instructor_approved && (
                <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">
                      Test completed - Update result
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleUpdateResult(test.test_id, 'Pass')}
                      className="flex items-center gap-1 bg-green-500 text-white py-1 px-2 rounded text-xs hover:bg-green-600 transition-colors"
                    >
                      <ThumbsUp className="h-3 w-3" />
                      Pass
                    </button>
                    <button
                      onClick={() => handleUpdateResult(test.test_id, 'Fail')}
                      className="flex items-center gap-1 bg-red-500 text-white py-1 px-2 rounded text-xs hover:bg-red-600 transition-colors"
                    >
                      <ThumbsDown className="h-3 w-3" />
                      Fail
                    </button>
                  </div>
                </div>
              )}

              <div className="flex gap-2">
                {!test.instructor_approved && (
                  <button
                    onClick={() => handleApprove(test.test_id)}
                    className="flex-1 flex items-center justify-center gap-1 bg-green-500 text-white py-2 px-3 rounded hover:bg-green-600 transition-colors text-sm"
                  >
                    <CheckCircle className="h-3 w-3" />
                    Approve
                  </button>
                )}
                <button
                  onClick={() => handleEdit(test)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(test.test_id)}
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

      {filteredTests.length === 0 && (
        <div className="text-center py-12">
          <ClipboardCheck className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No test bookings found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by booking your first test'}
          </p>
        </div>
      )}
    </div>
  );
}
