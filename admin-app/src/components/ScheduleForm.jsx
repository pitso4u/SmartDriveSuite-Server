import React, { useState, useEffect } from 'react';
import { Save, User, Calendar, Clock, Users } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';

const ScheduleForm = ({ 
  isOpen, 
  onClose, 
  editingSchedule, 
  onSubmit, 
  timeSlots,
  selectedSlot,
  scheduleType,
  instructors,
  maxCapacity,
  isSubmitting
}) => {
  const [learners, setLearners] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    learner_id: '',
    session_date: '',
    session_start_time: '',
    session_end_time: '',
    lesson_type: 'Theory',
    status: 'Scheduled',
    instructor_id: '',
    notes: ''
  });
  const [policy, setPolicy] = useState(null);
  const [durationMinutes, setDurationMinutes] = useState(60); // for driving
  const [driverSlots, setDriverSlots] = useState([]);
  const [learnerSlots, setLearnerSlots] = useState([]); // capacity-filtered fixed blocks
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [enrollments, setEnrollments] = useState([]); // for learner vehicle codes
  const [filteredInstructors, setFilteredInstructors] = useState([]);

  useEffect(() => {
    if (isOpen) {
      fetchLearners();
      fetchEnrollments();
      fetchPolicy();
      if (editingSchedule) {
        setFormData({
          learner_id: editingSchedule.learner_id || '',
          session_date: editingSchedule.session_date ? editingSchedule.session_date.split('T')[0] : '',
          session_start_time: editingSchedule.session_start_time || '',
          session_end_time: editingSchedule.session_end_time || '',
          lesson_type: editingSchedule.lesson_type || 'Theory',
          status: editingSchedule.status || 'Scheduled',
          instructor_id: editingSchedule.instructor_id || '',
          notes: editingSchedule.notes || ''
        });
      } else {
        // Calculate end time based on schedule type
        let calculatedEndTime = selectedSlot?.endTime || '';
        
        if (scheduleType === 'driving_appointment' && selectedSlot?.startTime && !calculatedEndTime) {
          // Calculate end time for driving appointments based on duration (default 60 minutes)
          const duration = selectedSlot.duration_minutes || 60;
          const [hours, minutes] = selectedSlot.startTime.split(':').map(Number);
          const startMinutes = hours * 60 + minutes;
          const endMinutes = startMinutes + duration;
          const endHours = Math.floor(endMinutes / 60);
          const endMins = endMinutes % 60;
          calculatedEndTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
        } else if (scheduleType === 'learner_license' && selectedSlot?.startTime && !calculatedEndTime) {
          // For learner license, find the matching slot from timeSlots to get the end time
          const matchingSlot = timeSlots?.find(slot => 
            (slot.startTime || slot.start_time) === selectedSlot.startTime
          );
          if (matchingSlot) {
            calculatedEndTime = matchingSlot.endTime || matchingSlot.end_time || '';
          }
        }
        
        setFormData({
          learner_id: '',
          session_date: selectedSlot?.date || '',
          session_start_time: selectedSlot?.startTime || '',
          session_end_time: calculatedEndTime,
          lesson_type: 'Theory',
          status: 'Scheduled',
          instructor_id: selectedSlot?.instructor_id || '',
          notes: ''
        });
        if (selectedSlot?.duration_minutes) setDurationMinutes(selectedSlot.duration_minutes);
      }
    }
  }, [isOpen, editingSchedule, selectedSlot, scheduleType, timeSlots]);

  useEffect(() => {
    // For learners: auto set end time based on chosen start from fixed slots
    const source = scheduleType === 'learner_license' && learnerSlots.length ? learnerSlots : timeSlots || [];
    if (scheduleType === 'learner_license' && formData.session_start_time && source.length) {
      const slot = source.find(s => (s.startTime || s.start_time) === formData.session_start_time);
      if (slot) {
        setFormData(prev => ({ ...prev, session_end_time: slot.endTime || slot.end_time }));
      }
    }
  }, [scheduleType, formData.session_start_time, timeSlots]);

  // For driving: auto-calculate end time when start time or duration changes
  useEffect(() => {
    if (scheduleType === 'driving_appointment' && formData.session_start_time && durationMinutes) {
      const [hours, minutes] = formData.session_start_time.split(':').map(Number);
      if (!isNaN(hours) && !isNaN(minutes)) {
        const startMinutes = hours * 60 + minutes;
        const endMinutes = startMinutes + durationMinutes;
        const endHours = Math.floor(endMinutes / 60);
        const endMins = endMinutes % 60;
        const calculatedEndTime = `${String(endHours).padStart(2, '0')}:${String(endMins).padStart(2, '0')}`;
        
        setFormData(prev => ({ ...prev, session_end_time: calculatedEndTime }));
      }
    }
  }, [scheduleType, formData.session_start_time, durationMinutes]);

  useEffect(() => {
    // For driving: fetch generated slots when date/duration/instructor changes
    const loadDriverSlots = async () => {
      if (scheduleType !== 'driving_appointment') return;
      // Require both date and instructor for accurate availability
      if (!formData.session_date || !formData.instructor_id) { setDriverSlots([]); return; }
      try {
        setLoadingSlots(true);
        const params = {
          type: 'drivers_license',
          date: formData.session_date,
          duration_minutes: durationMinutes,
        };
        params.instructor_id = formData.instructor_id;
        const res = await endpoints.schedules.getSlots(params);
        const slots = res.data?.data || res.data || [];
        setDriverSlots(slots);
      } catch (e) {
        toast.error('Failed to load available slots');
        setDriverSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    loadDriverSlots();
  }, [scheduleType, formData.session_date, durationMinutes, formData.instructor_id]);

  useEffect(() => {
    // For learners: fetch capacity-filtered fixed blocks from backend
    const loadLearnerSlots = async () => {
      if (scheduleType !== 'learner_license') return;
      if (!formData.session_date) { setLearnerSlots([]); return; }
      try {
        setLoadingSlots(true);
        const res = await endpoints.schedules.getSlots({ type: 'learners_license', date: formData.session_date });
        const slots = res.data?.data || res.data || [];
        // Normalize to match existing structure where used
        const normalized = slots.map((s, i) => ({ id: i+1, startTime: s.start_time, endTime: s.end_time, label: `${s.start_time} - ${s.end_time}` }));
        setLearnerSlots(normalized);
      } catch (e) {
        setLearnerSlots([]);
      } finally {
        setLoadingSlots(false);
      }
    };
    loadLearnerSlots();
  }, [scheduleType, formData.session_date]);

  // Filter instructors based on learner's vehicle code
  useEffect(() => {
    if (scheduleType === 'driving_appointment' && formData.learner_id && enrollments.length > 0) {
      const learnerEnrollment = enrollments.find(enrollment => 
        enrollment.learner_id == formData.learner_id && enrollment.status === 'Active'
      );
      
      if (learnerEnrollment && learnerEnrollment.license_code) {
        // Filter instructors who can train this vehicle code
        const compatibleInstructors = instructors.filter(instructor => 
          instructor.specializations && instructor.specializations.includes(learnerEnrollment.license_code)
        );
        setFilteredInstructors(compatibleInstructors);
        
        // If current instructor is not compatible, clear the selection
        if (formData.instructor_id && !compatibleInstructors.find(i => i.instructor_id == formData.instructor_id)) {
          setFormData(prev => ({ ...prev, instructor_id: '' }));
        }
      } else {
        setFilteredInstructors(instructors); // Show all if no enrollment found
      }
    } else {
      setFilteredInstructors(instructors); // Show all for learner_license or no learner selected
    }
  }, [formData.learner_id, enrollments, instructors, scheduleType]);

  const fetchLearners = async () => {
    try {
      setLoading(true);
      const response = await endpoints.learners.getAll();
      setLearners(response.data.data || response.data || []);
    } catch (error) {
      toast.error('Failed to fetch learners');
    } finally {
      setLoading(false);
    }
  };

  const fetchEnrollments = async () => {
    try {
      const response = await endpoints.enrollments.getAll();
      setEnrollments(response.data.data || response.data || []);
    } catch (error) {
      console.error('Failed to fetch enrollments:', error);
    }
  };

  const fetchPolicy = async () => {
    try {
      const res = await endpoints.schedules.getPolicy();
      setPolicy(res.data?.data || res.data || null);
    } catch (e) {
      setPolicy(null);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!formData.learner_id) {
      toast.error('Please select a learner');
      return;
    }
    
    if (!formData.session_date) {
      toast.error('Please select a date');
      return;
    }
    
    if (!formData.session_start_time || !formData.session_end_time) {
      toast.error('Please select start and end times');
      return;
    }
    
    // Check if date is in the past
    const selectedDate = new Date(formData.session_date);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (selectedDate < today) {
      toast.error('Cannot schedule sessions in the past');
      return;
    }
    
    try {
      await onSubmit(formData);
      // Don't close here - let parent handle closing after refresh
    } catch (error) {
      console.error('Form submission error:', error);
      // Keep form open on error so user can fix and retry
    }
  };

  const getSelectedLearner = () => {
    return learners.find(l => l.learner_id == formData.learner_id);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex min-h-screen items-center justify-center p-4">
        {/* Backdrop */}
        <div 
          className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
          onClick={onClose}
        />
        
        {/* Modal */}
        <div className="relative w-full max-w-2xl bg-white rounded-lg shadow-xl">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-gray-200">
            <div>
              <h3 className="text-lg font-medium text-gray-900">
                {editingSchedule ? 'Edit Schedule' : 'Add New Schedule'}
              </h3>
              <p className="text-xs text-gray-500 mt-1">
                {scheduleType === 'learner_license' ? 'Learner’s License • Fixed 2-hour blocks' : 'Driving License • 30m/1h dynamic slots'}
              </p>
            </div>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
          
          {/* Content */}
          <div className="p-6">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <User className="h-4 w-4 inline mr-1" />
                    Learner *
                  </label>
                  <select
                    name="learner_id"
                    value={formData.learner_id}
                    onChange={handleInputChange}
                    required
                    className="input"
                    disabled={loading}
                  >
                    <option value="">Select a learner</option>
                    {learners.map(learner => (
                      <option key={learner.learner_id} value={learner.learner_id}>
                        {learner.full_name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    <Calendar className="h-4 w-4 inline mr-1" />
                    Date *
                  </label>
                  <input
                    type="date"
                    name="session_date"
                    value={formData.session_date}
                    onChange={handleInputChange}
                    required
                    min={new Date().toISOString().split('T')[0]}
                    className="input"
                  />
                </div>

                {scheduleType === 'learner_license' ? (
                  <>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <Clock className="h-4 w-4 inline mr-1" />
                        Time Slot *
                      </label>
                      <select
                        name="session_start_time"
                        value={formData.session_start_time}
                        onChange={handleInputChange}
                        required
                        className="input"
                      >
                        <option value="">Select time slot</option>
                        {(learnerSlots.length ? learnerSlots : timeSlots).map(slot => (
                          <option key={slot.id} value={slot.startTime}>
                            {slot.label}
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-gray-500 mt-1">{loadingSlots ? 'Loading available blocks...' : 'End time auto-set to the 2-hour block.'}</p>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <Clock className="h-4 w-4 inline mr-1" />
                        End Time
                      </label>
                      <input
                        type="text"
                        value={formData.session_end_time}
                        readOnly
                        className="input bg-gray-100"
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <div className="relative">
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Duration *
                      </label>
                      <select
                        value={durationMinutes}
                        onChange={(e) => setDurationMinutes(parseInt(e.target.value))}
                        className="input"
                        required
                      >
                        <option value={30}>30 minutes</option>
                        <option value={60}>1 hour</option>
                      </select>
                      <span className="absolute right-2 top-8 text-xs text-gray-500">{loadingSlots ? 'Loading…' : `${driverSlots.length} slots`}</span>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        <Clock className="h-4 w-4 inline mr-1" />
                        Available Slots *
                      </label>
                      <select
                        name="session_start_time"
                        value={formData.session_start_time}
                        onChange={(e) => {
                          const start = e.target.value;
                          const selected = driverSlots.find(s => s.start_time === start);
                          setFormData(prev => ({ ...prev, session_start_time: start, session_end_time: selected?.end_time || '' }));
                        }}
                        required
                        className="input"
                        disabled={loadingSlots || !formData.session_date || !formData.instructor_id}
                      >
                        <option value="">{loadingSlots ? 'Loading slots...' : (!formData.session_date ? 'Select a date first' : (!formData.instructor_id ? 'Select an instructor first' : (driverSlots.length ? 'Select a start time' : 'No available slots')))}</option>
                        {driverSlots.length > 0 && driverSlots.map((slot, idx) => (
                          <option key={`drv-${idx}`} value={slot.start_time}>
                            {slot.start_time} - {slot.end_time}
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-gray-500 mt-1">Slots generated in 30-minute grid between operating hours.</p>
                    </div>
                  </>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Lesson Type
                  </label>
                  <select
                    name="lesson_type"
                    value={formData.lesson_type}
                    onChange={handleInputChange}
                    className="input"
                  >
                    <option value="Theory">Theory</option>
                    <option value="Practical">Practical</option>
                    <option value="Assessment">Assessment</option>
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
                    <option value="Scheduled">Scheduled</option>
                    <option value="Completed">Completed</option>
                    <option value="Cancelled">Cancelled</option>
                    <option value="Rescheduled">Rescheduled</option>
                    <option value="No_Show">No Show</option>
                  </select>
                </div>

                {scheduleType === 'driving_appointment' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Instructor *
                    </label>
                    <select
                      name="instructor_id"
                      value={formData.instructor_id}
                      onChange={handleInputChange}
                      required={scheduleType === 'driving_appointment'}
                      className="input"
                    >
                      <option value="">Select an instructor</option>
                      {filteredInstructors.map(instructor => (
                        <option key={instructor.instructor_id} value={instructor.instructor_id}>
                          {instructor.instructor_name}
                          {instructor.specializations && ` (${instructor.specializations.join(', ')})`}
                        </option>
                      ))}
                    </select>
                    {formData.learner_id && filteredInstructors.length === 0 && (
                      <p className="text-xs text-red-500 mt-1">
                        No instructors available for this learner's vehicle code. Please check learner enrollment.
                      </p>
                    )}
                    {formData.learner_id && filteredInstructors.length > 0 && filteredInstructors.length < instructors.length && (
                      <p className="text-xs text-blue-500 mt-1">
                        Showing {filteredInstructors.length} of {instructors.length} instructors qualified for this learner's vehicle code.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Policy/Capacity info */}
              {scheduleType === 'learner_license' && (
                <div className="bg-gray-50 rounded p-3 text-sm flex items-center gap-2">
                  <Users className="h-4 w-4 text-gray-500" />
                  <span>Class capacity: {policy?.learners_capacity ?? 30} learners per slot</span>
                </div>
              )}

              {/* Learner Info */}
              {getSelectedLearner() && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="font-medium text-sm mb-3">Learner Information</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">Name:</span>
                      <span className="ml-2 font-medium">{getSelectedLearner().full_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Email:</span>
                      <span className="ml-2">{getSelectedLearner().email}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Contact:</span>
                      <span className="ml-2">{getSelectedLearner().contact_number || 'N/A'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Status:</span>
                      <span className="ml-2">{getSelectedLearner().status}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Learner Type:</span>
                      <span className="ml-2 font-medium">{getSelectedLearner().learner_type || 'Beginner'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">License Type:</span>
                      <span className="ml-2">{getSelectedLearner().license_type || 'Learner_License'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Skill Level:</span>
                      <span className="ml-2">{getSelectedLearner().skill_level || 'Novice'}</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Previous Attempts:</span>
                      <span className="ml-2">{getSelectedLearner().previous_attempts || 0}</span>
                    </div>
                    {getSelectedLearner().preferred_instructor_name && (
                      <div>
                        <span className="text-gray-600">Preferred Instructor:</span>
                        <span className="ml-2">{getSelectedLearner().preferred_instructor_name}</span>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-600">Theory Progress:</span>
                      <span className="ml-2">{getSelectedLearner().theory_progress || 0}%</span>
                    </div>
                    <div>
                      <span className="text-gray-600">Practical Progress:</span>
                      <span className="ml-2">{getSelectedLearner().practical_progress || 0}%</span>
                    </div>
                  </div>
                  {getSelectedLearner().special_requirements && (
                    <div className="mt-3 pt-3 border-t border-gray-200">
                      <span className="text-gray-600 text-sm">Special Requirements:</span>
                      <p className="text-sm mt-1 text-gray-700">{getSelectedLearner().special_requirements}</p>
                    </div>
                  )}
                </div>
              )}

              {/* Notes */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  name="notes"
                  value={formData.notes}
                  onChange={handleInputChange}
                  rows={3}
                  className="input"
                  placeholder="Additional notes or special instructions..."
                />
              </div>

              <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="btn btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary flex items-center"
                  disabled={loading || isSubmitting}
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSubmitting ? 'Saving...' : (editingSchedule ? 'Update Schedule' : 'Create Schedule')}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ScheduleForm;
