import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  BookOpen, 
  Car,
  User,
  Calendar,
  Clock,
  FileText
} from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

export default function LessonTracking() {
  const [lessonDetails, setLessonDetails] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [editingLesson, setEditingLesson] = useState(null);
  // Descriptive source data
  const [schedules, setSchedules] = useState([]);
  const [enrollments, setEnrollments] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [learners, setLearners] = useState([]);
  const [formData, setFormData] = useState({
    schedule_id: '',
    enrollment_id: '',
    vehicle_id: '',
    lesson_number: 1,
    start_km: 0,
    end_km: 0,
    lesson_content: '',
    skills_practiced: '',
    instructor_feedback: ''
  });

  useEffect(() => {
    fetchLessonDetails();
    fetchReferenceData();
  }, []);

  const fetchLessonDetails = async () => {
    try {
      setLoading(true);
      const response = await endpoints.lessonDetails.getAll();
      setLessonDetails(Array.isArray(response.data) ? response.data : []);
    } catch (error) {
      toast.error('Failed to fetch lesson details');
      console.error('Error fetching lesson details:', error);
      setLessonDetails([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchReferenceData = async () => {
    try {
      const [sRes, eRes, vRes, lRes] = await Promise.all([
        endpoints.schedules.getAll?.() || Promise.resolve({ data: [] }),
        endpoints.enrollments.getAll?.() || Promise.resolve({ data: [] }),
        endpoints.vehicles.getAll?.() || Promise.resolve({ data: [] }),
        endpoints.learners.getAll?.() || Promise.resolve({ data: [] })
      ]);
      const sData = sRes.data?.data || sRes.data || [];
      const eData = eRes.data?.data || eRes.data || [];
      const vData = vRes.data?.data || vRes.data || [];
      const lData = lRes.data?.data || lRes.data || [];
      setSchedules(Array.isArray(sData) ? sData : []);
      setEnrollments(Array.isArray(eData) ? eData : []);
      setVehicles(Array.isArray(vData) ? vData : []);
      setLearners(Array.isArray(lData) ? lData : []);
    } catch (error) {
      console.error('Error fetching reference data:', error);
    }
  };

  const getLearnerNameById = (learnerId) => {
    const learner = learners.find(l => l.learner_id === learnerId);
    return learner?.full_name || `Learner #${learnerId}`;
  };

  const getEnrollmentLabel = (enrollmentId) => {
    const enr = enrollments.find(e => e.enrollment_id === parseInt(enrollmentId));
    if (!enr) return `Enrollment #${enrollmentId}`;
    const name = getLearnerNameById(enr.learner_id);
    return `Enrollment #${enrollmentId} - ${name}`;
  };

  const getScheduleLabel = (scheduleId) => {
    const sch = schedules.find(s => s.schedule_id === parseInt(scheduleId));
    if (!sch) return `Schedule #${scheduleId}`;
    
    // Build a descriptive label with date, time, learner, and type
    const parts = [];
    
    // Add date
    const date = sch.session_date || sch.date || sch.schedule_date || '';
    if (date) {
      // Format date nicely
      const dateStr = /^\d{4}-\d{2}-\d{2}/.test(date) 
        ? new Date(date + 'T00:00:00').toLocaleDateString('en-ZA', { day: '2-digit', month: '2-digit', year: 'numeric' })
        : date;
      parts.push(dateStr);
    }
    
    // Add time
    const startTime = sch.session_start_time || sch.start_time || '';
    const endTime = sch.session_end_time || sch.end_time || '';
    if (startTime && endTime) {
      parts.push(`${startTime}-${endTime}`);
    } else if (startTime) {
      parts.push(startTime);
    }
    
    // Add learner name
    const learnerName = sch.learner_name || (sch.learner_id ? getLearnerNameById(sch.learner_id) : '');
    if (learnerName && !learnerName.startsWith('Learner #')) {
      parts.push(learnerName);
    }
    
    // Add instructor for driving appointments
    if (sch.instructor_name) {
      parts.push(`Instructor: ${sch.instructor_name}`);
    }
    
    // Add schedule type
    const type = sch.schedule_type === 'learner_license' ? 'Learner' : 
                 sch.schedule_type === 'driving_appointment' ? 'Driving' : '';
    if (type) {
      parts.push(type);
    }
    
    const label = parts.length > 0 ? parts.join(' | ') : `Schedule #${scheduleId}`;
    return `#${scheduleId}: ${label}`;
  };

  const getVehicleLabel = (vehicleId) => {
    const veh = vehicles.find(v => v.vehicle_id === parseInt(vehicleId));
    if (!veh) return `Vehicle #${vehicleId}`;
    const reg = veh.registration_number || veh.reg_number || '';
    const make = veh.make || '';
    const model = veh.model || '';
    const parts = [reg, make, model].filter(Boolean).join(' ');
    return parts ? `${parts} (ID: ${vehicleId})` : `Vehicle #${vehicleId}`;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingLesson) {
        await endpoints.lessonDetails.update(editingLesson.lesson_detail_id, formData);
        toast.success('Lesson details updated successfully');
      } else {
        await endpoints.lessonDetails.create(formData);
        toast.success('Lesson details created successfully');
      }
      setShowForm(false);
      setEditingLesson(null);
      resetForm();
      fetchLessonDetails();
    } catch (error) {
      toast.error('Failed to save lesson details');
      console.error('Error saving lesson details:', error);
    }
  };

  const handleEdit = (lesson) => {
    setEditingLesson(lesson);
    setFormData({
      schedule_id: lesson.schedule_id,
      enrollment_id: lesson.enrollment_id,
      vehicle_id: lesson.vehicle_id,
      lesson_number: lesson.lesson_number,
      start_km: lesson.start_km || 0,
      end_km: lesson.end_km || 0,
      lesson_content: lesson.lesson_content || '',
      skills_practiced: lesson.skills_practiced || '',
      instructor_feedback: lesson.instructor_feedback || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this lesson detail?')) {
      try {
        await endpoints.lessonDetails.delete(id);
        toast.success('Lesson details deleted successfully');
        fetchLessonDetails();
      } catch (error) {
        toast.error('Failed to delete lesson details');
        console.error('Error deleting lesson details:', error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      schedule_id: '',
      enrollment_id: '',
      vehicle_id: '',
      lesson_number: 1,
      start_km: 0,
      end_km: 0,
      lesson_content: '',
      skills_practiced: '',
      instructor_feedback: ''
    });
  };

  const formatDate = (dateString) => {
    if (!dateString) return 'Not set';
    return new Date(dateString).toLocaleDateString();
  };

  const filteredLessons = Array.isArray(lessonDetails) ? lessonDetails.filter(lesson =>
    lesson.lesson_detail_id?.toString().includes(searchTerm) ||
    lesson.schedule_id?.toString().includes(searchTerm) ||
    lesson.enrollment_id?.toString().includes(searchTerm) ||
    lesson.vehicle_id?.toString().includes(searchTerm)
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
          <h1 className="text-2xl font-bold text-text">Enhanced Lesson Tracking</h1>
          <p className="text-textSecondary">Track detailed lesson information with KM and signatures</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 bg-primary text-white px-4 py-2 rounded-lg hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Add Lesson Details
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
        <input
          type="text"
          placeholder="Search by lesson ID, schedule ID, enrollment ID, or vehicle ID..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="w-full pl-10 pr-4 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
        />
      </div>

      {/* Lesson Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-surface p-6 rounded-lg w-full max-w-md max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-text mb-4">
              {editingLesson ? 'Edit Lesson Details' : 'Add Lesson Details'}
            </h2>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Schedule *
                  </label>
                  <select
                    required
                    value={formData.schedule_id}
                    onChange={(e) => setFormData({ ...formData, schedule_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select a schedule</option>
                    {schedules.map(s => (
                      <option key={`sch-${s.schedule_id}`} value={s.schedule_id}>
                        {getScheduleLabel(s.schedule_id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Enrollment *
                  </label>
                  <select
                    required
                    value={formData.enrollment_id}
                    onChange={(e) => setFormData({ ...formData, enrollment_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select an enrollment</option>
                    {enrollments.map(en => (
                      <option key={`enr-${en.enrollment_id}`} value={en.enrollment_id}>
                        {getEnrollmentLabel(en.enrollment_id)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Vehicle *
                  </label>
                  <select
                    required
                    value={formData.vehicle_id}
                    onChange={(e) => setFormData({ ...formData, vehicle_id: e.target.value })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  >
                    <option value="">Select a vehicle</option>
                    {vehicles.map(v => (
                      <option key={`veh-${v.vehicle_id}`} value={v.vehicle_id}>
                        {getVehicleLabel(v.vehicle_id)}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">
                    Lesson Number *
                  </label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={formData.lesson_number}
                    onChange={(e) => setFormData({ ...formData, lesson_number: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-text mb-1">Start KM</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.start_km}
                    onChange={(e) => setFormData({ ...formData, start_km: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-text mb-1">End KM</label>
                  <input
                    type="number"
                    min="0"
                    value={formData.end_km}
                    onChange={(e) => setFormData({ ...formData, end_km: parseInt(e.target.value) })}
                    className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Lesson Content
                </label>
                <textarea
                  rows={3}
                  value={formData.lesson_content}
                  onChange={(e) => setFormData({ ...formData, lesson_content: e.target.value })}
                  placeholder="What was covered in this lesson?"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Skills Practiced
                </label>
                <textarea
                  rows={3}
                  value={formData.skills_practiced}
                  onChange={(e) => setFormData({ ...formData, skills_practiced: e.target.value })}
                  placeholder="What skills were practiced?"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-text mb-1">
                  Instructor Feedback
                </label>
                <textarea
                  rows={3}
                  value={formData.instructor_feedback}
                  onChange={(e) => setFormData({ ...formData, instructor_feedback: e.target.value })}
                  placeholder="Instructor's feedback and notes"
                  className="w-full px-3 py-2 border border-border rounded-lg bg-background text-text focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-primary text-white py-2 px-4 rounded-lg hover:bg-primary/90 transition-colors"
                >
                  {editingLesson ? 'Update' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setEditingLesson(null);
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

      {/* Lesson Details Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredLessons.map((lesson) => {
          const kmDriven = lesson.end_km && lesson.start_km ? lesson.end_km - lesson.start_km : 0;
          
          return (
            <div key={lesson.lesson_detail_id} className="bg-surface border border-border rounded-lg p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-2">
                  <BookOpen className="h-6 w-6 text-primary" />
                  <div>
                    <h3 className="font-semibold text-text">Lesson #{lesson.lesson_number}</h3>
                    <p className="text-sm text-textSecondary">Detail ID: {lesson.lesson_detail_id}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Calendar className="h-4 w-4 text-textSecondary" />
                  <span className="text-sm text-textSecondary">
                    {formatDate(lesson.created_at)}
                  </span>
                </div>
              </div>

              <div className="space-y-2 mb-4">
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Schedule ID:</span>
                  <span className="text-text">{lesson.schedule_id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Enrollment ID:</span>
                  <span className="text-text">{lesson.enrollment_id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">Vehicle ID:</span>
                  <span className="text-text">{lesson.vehicle_id}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-textSecondary">KM Driven:</span>
                  <span className="text-text font-semibold">{kmDriven} km</span>
                </div>
              </div>

              {lesson.lesson_content && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-textSecondary" />
                    <span className="text-sm font-medium text-textSecondary">Lesson Content:</span>
                  </div>
                  <p className="text-sm text-text bg-background p-2 rounded">
                    {lesson.lesson_content}
                  </p>
                </div>
              )}

              {lesson.skills_practiced && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <User className="h-4 w-4 text-textSecondary" />
                    <span className="text-sm font-medium text-textSecondary">Skills Practiced:</span>
                  </div>
                  <p className="text-sm text-text bg-background p-2 rounded">
                    {lesson.skills_practiced}
                  </p>
                </div>
              )}

              {lesson.instructor_feedback && (
                <div className="mb-4">
                  <div className="flex items-center gap-2 mb-2">
                    <FileText className="h-4 w-4 text-textSecondary" />
                    <span className="text-sm font-medium text-textSecondary">Instructor Feedback:</span>
                  </div>
                  <p className="text-sm text-text bg-background p-2 rounded">
                    {lesson.instructor_feedback}
                  </p>
                </div>
              )}

              <div className="flex items-center justify-between mb-4 p-2 bg-background rounded">
                <div className="flex items-center gap-2">
                  <Car className="h-4 w-4 text-textSecondary" />
                  <span className="text-sm text-textSecondary">
                    {lesson.start_km} - {lesson.end_km} km
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-textSecondary" />
                  <span className="text-sm text-textSecondary">
                    {kmDriven} km driven
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(lesson)}
                  className="flex-1 flex items-center justify-center gap-1 bg-blue-500 text-white py-2 px-3 rounded hover:bg-blue-600 transition-colors text-sm"
                >
                  <Edit className="h-3 w-3" />
                  Edit
                </button>
                <button
                  onClick={() => handleDelete(lesson.lesson_detail_id)}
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

      {filteredLessons.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="h-12 w-12 text-textSecondary mx-auto mb-4" />
          <h3 className="text-lg font-medium text-text mb-2">No lesson details found</h3>
          <p className="text-textSecondary">
            {searchTerm ? 'Try adjusting your search terms' : 'Get started by adding lesson details for your sessions'}
          </p>
        </div>
      )}
    </div>
  );
}
