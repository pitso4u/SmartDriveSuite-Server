import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Calendar, BookOpen, Car, Users, Clock, Filter, RefreshCw } from 'lucide-react';
import { endpoints } from '../lib/api';
import toast from 'react-hot-toast';
import CalendarComponent from '../components/Calendar';
import TimeSlotDisplay from '../components/TimeSlotDisplay';
import DrivingGrid from '../components/DrivingGrid';
import ScheduleForm from '../components/ScheduleForm';
import { formatDateForInput, formatDateForDisplay } from '../utils/dateUtils';

// Time slots configuration
const TIME_SLOTS = [
  { id: 1, label: "8 AM - 10 AM", startTime: "08:00", endTime: "10:00", period: "Morning" },
  { id: 2, label: "10 AM - 12 PM", startTime: "10:00", endTime: "12:00", period: "Morning" },
  { id: 3, label: "2 PM - 4 PM", startTime: "14:00", endTime: "16:00", period: "Afternoon" },
  { id: 4, label: "4 PM - 6 PM", startTime: "16:00", endTime: "18:00", period: "Afternoon" }
];

// Capacity limits for different schedule types
const CAPACITY_LIMITS = {
  learner_license: 30, // Fixed class capacity
  driving_appointment: 1  // Practical lessons are typically 1-on-1
};

// Learner calendar max learners per fixed slot (used for monthly availability shading)
const MAX_LEARNERS_PER_SLOT = 30;

// Schedule types configuration
const SCHEDULE_TYPES = {
  learner_license: {
    label: 'Learner License',
    icon: BookOpen,
    color: 'bg-blue-500',
    description: 'Written tests and theory sessions'
  },
  driving_appointment: {
    label: 'Driving Appointment',
    icon: Car,
    color: 'bg-green-500',
    description: 'Practical driving lessons'
  }
};

export default function Schedules() {
  // State management
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSchedule, setEditingSchedule] = useState(null);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [viewMode, setViewMode] = useState('table'); // 'table' or 'calendar'
  const [slotAvailability, setSlotAvailability] = useState({});
  const [selectedSlot, setSelectedSlot] = useState(null);
  
  // New state for dual workflow
  const [activeWorkflow, setActiveWorkflow] = useState('learner_license'); // 'learner_license' or 'driving_appointment'
  const [statusFilter, setStatusFilter] = useState('All');
  const [instructorFilter, setInstructorFilter] = useState('All');
  const [instructors, setInstructors] = useState([]);
  const [selectedInstructors, setSelectedInstructors] = useState([]);
  const [stats, setStats] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calendarViewMode, setCalendarViewMode] = useState('daily'); // 'daily', 'weekly', or 'monthly' for driving appointments

  useEffect(() => {
    fetchSchedules();
    fetchInstructors();
    fetchStats();
  }, []);

  useEffect(() => {
    fetchSchedules();
  }, [activeWorkflow, statusFilter, instructorFilter]);

  useEffect(() => {
    if (viewMode === 'calendar') {
      fetchSlotAvailability();
    }
    // keep table/grid in sync when date changes
    fetchSchedules();
  }, [selectedDate, viewMode, currentMonth, activeWorkflow]);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      
      // Build query parameters
      const params = {};
      if (activeWorkflow !== 'All') {
        params.schedule_type = activeWorkflow;
      }
      if (statusFilter !== 'All') {
        params.status = statusFilter;
      }
      if (instructorFilter !== 'All') {
        params.instructor_id = instructorFilter;
      }
      
      const response = await endpoints.schedules.getAll(params);
      const raw = response.data.data || response.data || [];

      // Enrich with ordinal within class group based on arrival order
      const toISO = (val) => {
        if (!val) return '';
        if (/^\d{4}-\d{2}-\d{2}/.test(val)) return String(val).split('T')[0];
        // assume dd/MM/yyyy
        if (/^\d{2}\/\d{2}\/\d{4}$/.test(val)) {
          const [dd, mm, yyyy] = val.split('/');
          return `${yyyy}-${mm}-${dd}`;
        }
        return String(val);
      };

      const keyed = raw.map(s => {
        const session_date_iso = toISO(s.session_date);
        return {
          ...s,
          session_date_iso,
          groupKey: `${session_date_iso}|${s.session_start_time}|${s.session_end_time}|${s.schedule_type}`
        };
      });

      const groups = new Map();
      for (const item of keyed) {
        if (!groups.has(item.groupKey)) groups.set(item.groupKey, []);
        groups.get(item.groupKey).push(item);
      }

      for (const [, arr] of groups) {
        arr.sort((a, b) => {
          if (a.schedule_id && b.schedule_id) return a.schedule_id - b.schedule_id;
          const ad = new Date(a.created_at || 0).getTime();
          const bd = new Date(b.created_at || 0).getTime();
          return ad - bd;
        });
        arr.forEach((item, idx) => {
          item.ordinalInGroup = idx + 1;
          item.groupSize = arr.length;
          item.capacityForDisplay = item.max_capacity || (item.schedule_type === 'learner_license' ? 30 : 1);
        });
      }

      keyed.sort((a, b) => {
        const da = `${a.session_date_iso}|${a.session_start_time}|${a.session_end_time}`;
        const db = `${b.session_date_iso}|${b.session_start_time}|${b.session_end_time}`;
        if (da < db) return -1; if (da > db) return 1;
        return (a.ordinalInGroup || 0) - (b.ordinalInGroup || 0);
      });

      setSchedules(keyed);
    } catch (error) {
      console.error('Error fetching schedules:', error);
      toast.error('Failed to fetch schedules');
    } finally {
      setLoading(false);
    }
  };

  const fetchInstructors = async () => {
    try {
      const response = await endpoints.instructors.getAll();
      const list = response.data.data || response.data || [];
      setInstructors(list);
      // default: show all instructors in driving grid
      setSelectedInstructors(list.map(i => i.instructor_id));
    } catch (error) {
      console.error('Error fetching instructors:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const response = await endpoints.schedules.getStats();
      setStats(response.data.data);
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const handleRefresh = () => {
    fetchSchedules();
    fetchStats();
  };



  const fetchSlotAvailability = async () => {
    try {
      // Fetch availability for the entire current month in a single API call
      const year = currentMonth.getFullYear();
      const month = currentMonth.getMonth() + 1;
      
      console.log(`🔄 Fetching monthly availability for ${year}-${month}...`);
      const response = await endpoints.schedules.getMonthlyAvailability(year, month);
      
      if (response.data && response.data.data) {
        console.log('✅ Monthly availability received:', response.data.data);
        setSlotAvailability(response.data.data);
        console.log('📅 Calendar data updated successfully');
      } else {
        console.warn('⚠️ No availability data received');
      }
    } catch (error) {
      console.error('❌ Failed to fetch monthly availability:', error);
      toast.error('Failed to load monthly availability.');
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this schedule?')) {
      try {
        await endpoints.schedules.delete(id);
        toast.success('Schedule deleted successfully');
        
        // Refresh all data
        await fetchSchedules();
        await fetchStats();
        
        // Always refresh slot availability for calendar view
        if (viewMode === 'calendar') {
          await fetchSlotAvailability();
        }
      } catch (error) {
        toast.error('Failed to delete schedule');
      }
    }
  };

  const handleAddNew = () => {
    setEditingSchedule(null);
    setSelectedSlot(null);
    setIsModalOpen(true);
  };

  const handleEdit = (schedule) => {
    // Ensure the date is in the correct format for HTML date input (YYYY-MM-DD)
    const formattedSchedule = {
      ...schedule,
      session_date: formatDateForInput(schedule.session_date)
    };
    setEditingSchedule(formattedSchedule);
    setSelectedSlot(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (formData) => {
    try {
      setIsSubmitting(true);
      
      // Add workflow-specific defaults
      const enhancedFormData = {
        ...formData,
        schedule_type: activeWorkflow,
        max_capacity: CAPACITY_LIMITS[activeWorkflow]
      };
      
      if (editingSchedule) {
        await endpoints.schedules.update(editingSchedule.schedule_id, enhancedFormData);
        toast.success('Schedule updated successfully');
      } else {
        await endpoints.schedules.create(enhancedFormData);
        toast.success('Schedule created successfully');
      }
      
      // Close the modal first
      setIsModalOpen(false);
      setEditingSchedule(null);
      setSelectedSlot(null);
      
      // Refresh all data
      await fetchSchedules();
      await fetchStats();
      
      // Always refresh slot availability for calendar view
      if (viewMode === 'calendar') {
        await fetchSlotAvailability();
      }
    } catch (error) {
      console.error('Error submitting schedule:', error);
      const message = error.response?.data?.message || (editingSchedule ? 'Failed to update schedule' : 'Failed to create schedule');
      toast.error(message);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookSlot = (slot) => {
    setSelectedSlot(slot);
    setEditingSchedule(null);
    setIsModalOpen(true);
  };

  
  const filteredSchedules = schedules.filter(schedule => {
    const matchesSearch = schedule.learner_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.instructor_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         schedule.session_date?.includes(searchTerm) ||
                         schedule.session_start_time?.includes(searchTerm) ||
                         schedule.lesson_type?.toLowerCase().includes(searchTerm.toLowerCase());
    
    return matchesSearch;
  });

  const getWorkflowStats = () => {
    if (!stats) return null;
    
    const workflowStats = stats[activeWorkflow] || {};
    const totalScheduled = Object.values(workflowStats).reduce((sum, stat) => sum + stat.count, 0);
    const completed = workflowStats.Completed?.count || 0;
    const pending = workflowStats.Scheduled?.count || 0;
    
    return { totalScheduled, completed, pending };
  };

  const getScheduleTypeIcon = (scheduleType) => {
    const typeConfig = SCHEDULE_TYPES[scheduleType];
    return typeConfig ? typeConfig.icon : BookOpen;
  };

  const getScheduleTypeColor = (scheduleType) => {
    const typeConfig = SCHEDULE_TYPES[scheduleType];
    return typeConfig ? typeConfig.color : 'bg-gray-500';
  };

  // Calendar functions
  const getAvailabilityForDate = (date) => {
    if (!date) return { available: 0, total: TIME_SLOTS.length * MAX_LEARNERS_PER_SLOT };
    
    // Format date as YYYY-MM-DD without timezone conversion
    const dateStr = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
    
    console.log(`📊 Getting availability for ${dateStr}, activeWorkflow: ${activeWorkflow}`);
    console.log('📊 slotAvailability data:', slotAvailability);
    
    // For driving appointments, use the API data from slotAvailability
    if (activeWorkflow === 'driving_appointment') {
      const apiDay = slotAvailability[dateStr];
      console.log(`🚗 Driving appointment data for ${dateStr}:`, apiDay);
      
      if (apiDay && typeof apiDay === 'object' && !Array.isArray(apiDay)) {
        // API returns: {"08:00:00-10:00:00": {"booked": "4", "available": 0}, ...}
        let totalBooked = 0;
        let totalAvailable = 0;
        
        Object.values(apiDay).forEach(slotInfo => {
          totalBooked += Number(slotInfo?.booked || 0);
          totalAvailable += Number(slotInfo?.available || 0);
        });
        
        const total = totalBooked + totalAvailable;
        console.log(`🚗 Calculated driving availability: ${totalAvailable}/${total} (booked: ${totalBooked})`);
        return { available: totalAvailable, total: total };
      }
      
      // Fallback: count from schedules if API data not available
      const drivingDay = schedules.filter(s => 
        (s.session_date === dateStr || s.session_date_iso === dateStr) && 
        s.schedule_type === 'driving_appointment'
      );
      const totalDrivingSlots = 22; // Approximate daily grid capacity
      const bookedDriving = drivingDay.length;
      console.log(`🚗 Fallback driving calculation: ${totalDrivingSlots - bookedDriving}/${totalDrivingSlots} (booked: ${bookedDriving})`);
      return { available: Math.max(0, totalDrivingSlots - bookedDriving), total: totalDrivingSlots };
    }

    // For learner license, use the existing logic
    const totalSlots = TIME_SLOTS.length * MAX_LEARNERS_PER_SLOT;
    const apiDay = slotAvailability[dateStr];
    
    console.log(`📚 Learner license data for ${dateStr}:`, apiDay);
    
    // If API returned map of slots {"08:00-10:00": {booked, available}, ...}
    if (apiDay && typeof apiDay === 'object' && !Array.isArray(apiDay)) {
      const booked = Object.values(apiDay).reduce((sum, info) => sum + Number(info?.booked || 0), 0);
      const available = Math.max(0, totalSlots - booked);
      console.log(`📚 API learner calculation: ${available}/${totalSlots} (booked: ${booked})`);
      return { available, total: totalSlots };
    }
    
    // If API returned array with booked_count
    if (Array.isArray(apiDay)) {
      const booked = apiDay.reduce((sum, slot) => sum + Number(slot.booked_count || 0), 0);
      const available = Math.max(0, totalSlots - booked);
      console.log(`📚 Array API learner calculation: ${available}/${totalSlots} (booked: ${booked})`);
      return { available, total: totalSlots };
    }
    
    // Fallback to local calculation
    const daySchedules = schedules.filter(s => s.session_date_iso === dateStr || s.session_date === dateStr);
    let booked = 0;
    TIME_SLOTS.forEach(slot => {
      const slotSchedules = daySchedules.filter(s => 
        s.session_start_time === slot.startTime && s.session_end_time === slot.endTime
      );
      booked += slotSchedules.length;
    });
    
    const available = Math.max(0, totalSlots - booked);
    console.log(`📚 Fallback learner calculation: ${available}/${totalSlots} (booked: ${booked})`);
    return { available, total: totalSlots };
  };

  const getAvailabilityColor = (available, total) => {
    const percentage = (available / total) * 100;
    if (percentage < 25) return 'bg-red-100 text-red-800';
    if (percentage < 50) return 'bg-yellow-100 text-yellow-800';
    return 'bg-green-100 text-green-800';
  };

  const handleDateClick = (date) => {
    setSelectedDate(date);
  };

  const handleMonthChange = (direction) => {
    setCurrentMonth(prev => {
      const newMonth = new Date(prev);
      newMonth.setMonth(prev.getMonth() + direction);
      return newMonth;
    });
  };

  const getWeekDates = (date) => {
    const current = new Date(date);
    const first = current.getDate() - current.getDay(); // First day is Sunday
    const weekDates = [];
    
    for (let i = 0; i < 7; i++) {
      const day = new Date(current);
      day.setDate(first + i);
      weekDates.push(day);
    }
    
    return weekDates;
  };

  const handleWeekChange = (direction) => {
    setSelectedDate(prev => {
      const newDate = new Date(prev);
      newDate.setDate(prev.getDate() + (direction * 7));
      return newDate;
    });
  };

  const getMonthDates = (month) => {
    const year = month.getFullYear();
    const monthIdx = month.getMonth();
    const firstDay = new Date(year, monthIdx, 1);
    const lastDay = new Date(year, monthIdx + 1, 0);
    const dates = [];
    
    for (let d = new Date(firstDay); d <= lastDay; d.setDate(d.getDate() + 1)) {
      dates.push(new Date(d));
    }
    
    return dates;
  };

  // Color coding for instructors
  const getInstructorColor = (instructorName) => {
    const colors = {
      'David Dlamini': 'bg-blue-500',
      'Pitso Soetsang': 'bg-green-500', 
      'Kokolofithwe Moloi': 'bg-purple-500',
      'David': 'bg-blue-500',
      'Pitso': 'bg-green-500',
      'Kokolofithwe': 'bg-purple-500'
    };
    return colors[instructorName] || 'bg-gray-500';
  };

  const getInstructorCode = (instructorName) => {
    const codes = {
      'David Dlamini': '8',
      'Pitso Soetsang': '10', 
      'Kokolofithwe Moloi': '14',
      'David': '8',
      'Pitso': '10',
      'Kokolofithwe': '14'
    };
    return codes[instructorName] || '?';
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
      {/* Header with Workflow Selection */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Schedule Management</h1>
          <p className="text-gray-600">Manage learner license tests and driving appointments</p>
          <div className="mt-1 text-xs text-gray-500">
            {activeWorkflow === 'learner_license' ? 'Learner’s: fixed 2-hour blocks (Mon–Fri: 4 slots, Sat: 3 slots)' : 'Driving: 30m or 1h slots between 07:00–18:00 (configurable 19:00)'}
          </div>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setViewMode('table')}
            className={`btn ${viewMode === 'table' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Table View
          </button>
          <button 
            onClick={() => setViewMode('calendar')}
            className={`btn ${viewMode === 'calendar' ? 'btn-primary' : 'btn-secondary'}`}
          >
            Calendar View
          </button>
          <button 
            onClick={handleAddNew}
            className="btn btn-primary flex items-center"
            disabled={isSubmitting}
          >
            <Plus className="h-4 w-4 mr-2" />
            {activeWorkflow === 'learner_license' ? 'Add Learner Class' : 'Add Driving Slot'}
          </button>
        </div>
      </div>

      {/* Workflow Selector */}
      <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
        <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-text mb-2">Select Workflow</h2>
            <div className="flex gap-2">
              {Object.entries(SCHEDULE_TYPES).map(([key, config]) => {
                const Icon = config.icon;
                const isActive = activeWorkflow === key;
                return (
                  <button
                    key={key}
                    onClick={() => setActiveWorkflow(key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all duration-200 ${
                      isActive 
                        ? `${config.color} text-white shadow-lg` 
                        : 'bg-background text-text hover:bg-secondary'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="font-medium">{config.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="text-sm text-textSecondary mt-2">
              {SCHEDULE_TYPES[activeWorkflow]?.description}
            </p>
          </div>
          
          {/* Stats for current workflow */}
          {(() => {
            const workflowStats = getWorkflowStats();
            if (!workflowStats) return null;
            
            return (
              <div className="flex gap-4">
                <div className="text-center">
                  <div className="text-2xl font-bold text-text">{workflowStats.totalScheduled}</div>
                  <div className="text-xs text-textSecondary">Total</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-success">{workflowStats.completed}</div>
                  <div className="text-xs text-textSecondary">Completed</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-warning">{workflowStats.pending}</div>
                  <div className="text-xs text-textSecondary">Pending</div>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {viewMode === 'table' ? (
        // Table View
        <>
          <div className="bg-surface rounded-lg shadow p-6 neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
            <div className="flex flex-col lg:flex-row gap-4">
              <div className="flex-1">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-textSecondary h-4 w-4" />
                  <input
                    type="text"
                    placeholder="Search schedules by learner, instructor, date, or lesson type..."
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
                  <option value="Scheduled">Scheduled</option>
                  <option value="Completed">Completed</option>
                  <option value="Cancelled">Cancelled</option>
                  <option value="Rescheduled">Rescheduled</option>
                  <option value="No_Show">No Show</option>
                </select>
                
                {activeWorkflow === 'driving_appointment' && (
                  <select
                    value={instructorFilter}
                    onChange={(e) => setInstructorFilter(e.target.value)}
                    className="input"
                  >
                    <option value="All">All Instructors</option>
                    {instructors.map(instructor => (
                      <option key={instructor.instructor_id} value={instructor.instructor_id}>
                        {instructor.instructor_name}
                      </option>
                    ))}
                  </select>
                )}
                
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
                      Date &amp; Time
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Learner
                    </th>
                    {activeWorkflow === 'driving_appointment' && (
                      <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                        Instructor
                      </th>
                    )}
                    <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Lesson Type
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Status
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">
                      Capacity
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-surface divide-y divide-border">
                  {filteredSchedules.map((schedule) => (
                    <tr key={schedule.schedule_id} className="hover:bg-background hover:neon-glow-soft transition-all duration-200">
                      <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                        <div className="flex space-x-2">
                          <button 
                            onClick={() => handleEdit(schedule)}
                            className="text-primary-600 hover:text-primary-900"
                            title="Edit schedule"
                          >
                            <Edit className="h-4 w-4" />
                          </button>
                          <button
                            onClick={() => handleDelete(schedule.schedule_id)}
                            className="text-red-600 hover:text-red-900"
                            title="Delete schedule"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          <Calendar className="h-5 w-5 text-textSecondary mr-2" />
                          <div>
                            <div className="text-sm font-medium text-text">
                              {(() => {
                                const v = schedule.session_date || '';
                                const isISO = /^\d{4}-\d{2}-\d{2}/.test(v);
                                return isISO ? formatDateForDisplay(v) : v; // show as-is if already formatted
                              })()}
                            </div>
                            <div className="text-sm text-textSecondary">
                              {schedule.session_start_time} - {schedule.session_end_time}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                        {schedule.learner_name}
                      </td>
                      {activeWorkflow === 'driving_appointment' && (
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                          {schedule.instructor_name || 'Not assigned'}
                        </td>
                      )}
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex items-center">
                          {(() => {
                            const Icon = getScheduleTypeIcon(schedule.schedule_type);
                            return <Icon className="h-4 w-4 mr-2 text-textSecondary" />;
                          })()}
                          <span className="text-sm text-text">
                            {schedule.lesson_type || 'Theory'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${
                          schedule.status === 'Completed' 
                            ? 'bg-green-100 text-green-800' 
                            : schedule.status === 'Scheduled'
                            ? 'bg-blue-100 text-blue-800'
                            : schedule.status === 'Cancelled'
                            ? 'bg-red-100 text-red-800'
                            : schedule.status === 'No_Show'
                            ? 'bg-orange-100 text-orange-800'
                            : 'bg-yellow-100 text-yellow-800'
                        }`}>
                          {schedule.status || 'Scheduled'}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-text">
                        <div className="flex items-center">
                          <Users className="h-4 w-4 mr-1 text-textSecondary" />
                          <span>{schedule.ordinalInGroup || 1}/{schedule.capacityForDisplay || (schedule.schedule_type === 'learner_license' ? 30 : 1)}</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        // Calendar View (distinct per workflow)
        <div className="space-y-6">
          {activeWorkflow === 'learner_license' ? (
            <>
              <div className="text-sm text-textSecondary">
                Fixed 2-hour blocks: Mon–Fri 08:00–10:00, 10:00–12:00, 14:00–16:00, 16:00–18:00; Sat 08:00–10:00, 10:00–12:00, 14:00–16:00.
              </div>
              {/* Table first (list) */}
              <div className="bg-surface rounded-lg shadow overflow-hidden neon-glow-soft hover:neon-glow transition-all duration-300 neon-border">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-border">
                    <thead className="bg-background">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Actions</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Date &amp; Time</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Learner</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Lesson Type</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Status</th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-textSecondary uppercase tracking-wider">Capacity</th>
                      </tr>
                    </thead>
                    <tbody className="bg-surface divide-y divide-border">
                      {filteredSchedules
                        .filter(s => s.schedule_type === 'learner_license')
                        .map((schedule) => (
                          <tr key={schedule.schedule_id} className="hover:bg-background hover:neon-glow-soft transition-all duration-200">
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                              <div className="flex space-x-2">
                                <button onClick={() => handleEdit(schedule)} className="text-primary-600 hover:text-primary-900" title="Edit schedule"><Edit className="h-4 w-4" /></button>
                                <button onClick={() => handleDelete(schedule.schedule_id)} className="text-red-600 hover:text-red-900" title="Delete schedule"><Trash2 className="h-4 w-4" /></button>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <div className="flex items-center">
                                <Calendar className="h-5 w-5 text-textSecondary mr-2" />
                                <div>
                                  <div className="text-sm font-medium text-text">{(() => { const v = schedule.session_date || ''; const isISO = /^\d{4}-\d{2}-\d{2}/.test(v); return isISO ? formatDateForDisplay(v) : v; })()}</div>
                                  <div className="text-sm text-textSecondary">{schedule.session_start_time} - {schedule.session_end_time}</div>
                                </div>
                              </div>
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text">{schedule.learner_name}</td>
                            <td className="px-6 py-4 whitespace-nowrap"><span className="text-sm text-text">{schedule.lesson_type || 'Theory'}</span></td>
                            <td className="px-6 py-4 whitespace-nowrap"><span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${schedule.status === 'Completed' ? 'bg-green-100 text-green-800' : schedule.status === 'Scheduled' ? 'bg-blue-100 text-blue-800' : schedule.status === 'Cancelled' ? 'bg-red-100 text-red-800' : schedule.status === 'No_Show' ? 'bg-orange-100 text-orange-800' : 'bg-yellow-100 text-yellow-800'}`}>{schedule.status || 'Scheduled'}</span></td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-text"><div className="flex items-center"><Users className="h-4 w-4 mr-1 text-textSecondary" /><span>{schedule.ordinalInGroup || 1}/{schedule.capacityForDisplay || 30}</span></div></td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
              <CalendarComponent
                currentMonth={currentMonth}
                selectedDate={selectedDate}
                onMonthChange={handleMonthChange}
                onDateClick={handleDateClick}
                getAvailabilityForDate={getAvailabilityForDate}
                getAvailabilityColor={getAvailabilityColor}
              />
              <TimeSlotDisplay
                selectedDate={selectedDate}
                timeSlots={TIME_SLOTS}
                schedules={schedules}
                maxLearnersPerSlot={MAX_LEARNERS_PER_SLOT}
                onBookSlot={handleBookSlot}
                slotAvailability={slotAvailability}
              />
            </>
          ) : (
            <>
              <div className="text-sm text-textSecondary">
                Driving appointments: dynamic 30/60-minute grid between 07:00–18:00 (configurable to 19:00). Availability depends on instructor and existing bookings.
              </div>
              
              {/* Calendar View Mode Toggle */}
              <div className="flex items-center justify-between gap-4 bg-surface rounded-lg shadow p-4 neon-glow-soft">
                <div className="flex items-center gap-3">
                  <label className="text-xs text-textSecondary">Instructors in grid</label>
                  <select
                    multiple
                    value={selectedInstructors}
                    onChange={(e) => {
                      const values = Array.from(e.target.selectedOptions).map(o => Number(o.value));
                      setSelectedInstructors(values);
                    }}
                    className="input min-w-[240px] h-24"
                  >
                    {instructors.map(i => (
                      <option key={i.instructor_id} value={i.instructor_id}>{i.instructor_name}</option>
                    ))}
                  </select>
                </div>
                
                <div className="flex gap-2">
                  <button
                    onClick={() => setCalendarViewMode('daily')}
                    className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                      calendarViewMode === 'daily'
                        ? 'bg-primary text-white shadow-lg'
                        : 'bg-background text-text hover:bg-secondary'
                    }`}
                  >
                    Daily
                  </button>
                  <button
                    onClick={() => setCalendarViewMode('weekly')}
                    className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                      calendarViewMode === 'weekly'
                        ? 'bg-primary text-white shadow-lg'
                        : 'bg-background text-text hover:bg-secondary'
                    }`}
                  >
                    Weekly
                  </button>
                  <button
                    onClick={() => setCalendarViewMode('monthly')}
                    className={`px-4 py-2 rounded-lg transition-all duration-200 ${
                      calendarViewMode === 'monthly'
                        ? 'bg-primary text-white shadow-lg'
                        : 'bg-background text-text hover:bg-secondary'
                    }`}
                  >
                    Monthly
                  </button>
                </div>
              </div>

              {/* Instructor Code Legend */}
              <div className="bg-surface rounded-lg shadow p-3 neon-glow-soft">
                <div className="text-xs text-textSecondary font-semibold mb-2">Instructor Codes:</div>
                <div className="flex gap-4">
                  {instructors.map(instructor => (
                    <div key={instructor.instructor_id} className="flex items-center gap-2">
                      <div className={`w-4 h-4 rounded-full ${getInstructorColor(instructor.instructor_name)} flex items-center justify-center text-white text-xs font-bold`}>
                        {getInstructorCode(instructor.instructor_name)}
                      </div>
                      <span className="text-xs text-text">{instructor.instructor_name}</span>
                    </div>
                  ))}
                </div>
              </div>
              {/* Conditional Driving Grid based on view mode */}
              {calendarViewMode === 'daily' && (
                <>
                  <div className="flex items-center justify-between bg-surface rounded-lg shadow p-4 neon-glow-soft">
                    <button
                      onClick={() => {
                        const newDate = new Date(selectedDate);
                        newDate.setDate(selectedDate.getDate() - 1);
                        setSelectedDate(newDate);
                      }}
                      className="btn btn-secondary"
                    >
                      ← Previous Day
                    </button>
                    <h3 className="text-lg font-semibold text-text">
                      {selectedDate.toLocaleDateString('en-ZA', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                    </h3>
                    <button
                      onClick={() => {
                        const newDate = new Date(selectedDate);
                        newDate.setDate(selectedDate.getDate() + 1);
                        setSelectedDate(newDate);
                      }}
                      className="btn btn-secondary"
                    >
                      Next Day →
                    </button>
                  </div>
                  <DrivingGrid
                    date={`${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`}
                    instructors={instructors.filter(i => selectedInstructors.includes(i.instructor_id))}
                    schedules={schedules}
                    onBookSlot={({ date, instructor_id, session_start_time, duration_minutes }) => {
                      setEditingSchedule(null);
                      setSelectedSlot({ startTime: session_start_time, endTime: null, date, instructor_id, duration_minutes });
                      setIsModalOpen(true);
                    }}
                    onEditBooking={(booking) => {
                      const formatted = { ...booking, session_date: formatDateForInput(booking.session_date) };
                      setEditingSchedule(formatted);
                      setIsModalOpen(true);
                    }}
                    onDeleteBooking={async (id) => {
                      if (window.confirm('Delete this booking?')) {
                        await endpoints.schedules.delete(id);
                        toast.success('Booking deleted successfully');
                        
                        // Refresh all data
                        await fetchSchedules();
                        await fetchStats();
                        if (viewMode === 'calendar') await fetchSlotAvailability();
                      }
                    }}
                    onMoveBooking={async ({ schedule_id, date, instructor_id, session_start_time, session_end_time }) => {
                      try {
                        await endpoints.schedules.update(schedule_id, {
                          learner_id: schedules.find(s => s.schedule_id === schedule_id)?.learner_id,
                          session_date: date,
                          session_start_time,
                          session_end_time,
                          instructor_id,
                        });
                        toast.success('Booking moved successfully');
                        
                        // Refresh all data
                        await fetchSchedules();
                        await fetchStats();
                        if (viewMode === 'calendar') await fetchSlotAvailability();
                      } catch (e) {
                        toast.error('Failed to move booking');
                      }
                    }}
                  />
                </>
              )}

              {calendarViewMode === 'weekly' && (
                <>
                  <div className="flex items-center justify-between bg-surface rounded-lg shadow p-4 neon-glow-soft">
                    <button onClick={() => handleWeekChange(-1)} className="btn btn-secondary">
                      ← Previous Week
                    </button>
                    <h3 className="text-lg font-semibold text-text">
                      Week of {getWeekDates(selectedDate)[0].toLocaleDateString('en-ZA', { month: 'short', day: 'numeric', year: 'numeric' })}
                    </h3>
                    <button onClick={() => handleWeekChange(1)} className="btn btn-secondary">
                      Next Week →
                    </button>
                  </div>
                  <div className="grid grid-cols-7 gap-2">
                    {getWeekDates(selectedDate).map((date, idx) => {
                      const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
                      // Filter schedules using both session_date and session_date_iso for compatibility
                      const daySchedules = schedules.filter(s => {
                        const isDrivingAppointment = s.schedule_type === 'driving_appointment';
                        const matchesDate = s.session_date === dateStr || s.session_date_iso === dateStr;
                        return isDrivingAppointment && matchesDate;
                      });
                      
                      // Debug logging for the first day of the week
                      if (idx === 0) {
                        console.log(`Weekly view - Date: ${dateStr}, Found ${daySchedules.length} appointments`);
                        console.log('All driving appointments:', schedules.filter(s => s.schedule_type === 'driving_appointment').map(s => ({ date: s.session_date, iso: s.session_date_iso, learner: s.learner_name })));
                      }
                      const isToday = date.toDateString() === new Date().toDateString();
                      
                      return (
                        <div 
                          key={idx} 
                          className={`bg-surface rounded-lg shadow p-3 neon-glow-soft ${isToday ? 'ring-2 ring-primary' : ''} relative group`}
                        >
                          <div className="text-center mb-2">
                            <div className="text-xs text-textSecondary font-semibold">
                              {date.toLocaleDateString('en-US', { weekday: 'short' })}
                            </div>
                            <div className="text-lg font-bold text-text">
                              {date.getDate()}
                            </div>
                          </div>
                          
                          {/* Add Appointment Button */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedSlot({ date: dateStr, startTime: '08:00', endTime: null });
                              setEditingSchedule(null);
                              setIsModalOpen(true);
                            }}
                            className="absolute top-2 right-2 bg-primary text-white p-1 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/90"
                            title="Add appointment"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          
                          <div 
                            className="space-y-1 max-h-96 overflow-y-auto cursor-pointer"
                            onClick={() => {
                              setSelectedDate(date);
                              setCalendarViewMode('daily');
                            }}
                          >
                            {daySchedules.length === 0 ? (
                              <div className="text-xs text-textSecondary text-center py-2">No appointments</div>
                            ) : (
                              daySchedules.map(sch => (
                                <div 
                                  key={sch.schedule_id} 
                                  className="text-xs bg-background p-1 rounded hover:bg-primary/10 transition-colors"
                                  title={`${sch.learner_name} - ${sch.instructor_name} (${sch.session_start_time}-${sch.session_end_time})`}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    const formatted = { ...sch, session_date: formatDateForInput(sch.session_date) };
                                    setEditingSchedule(formatted);
                                    setIsModalOpen(true);
                                  }}
                                >
                                  <div className="flex items-center justify-between">
                                    <div className="font-semibold truncate text-primary">{sch.session_start_time}</div>
                                    <div className={`w-3 h-3 rounded-full ${getInstructorColor(sch.instructor_name)} flex items-center justify-center text-white text-[8px] font-bold`}>
                                      {getInstructorCode(sch.instructor_name)}
                                    </div>
                                  </div>
                                  <div className="truncate text-text font-medium">{sch.learner_name}</div>
                                  <div className="truncate text-textSecondary text-[10px] font-semibold">{sch.instructor_name}</div>
                                </div>
                              ))
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}

              {calendarViewMode === 'monthly' && (
                <>
                  <div className="flex items-center justify-between bg-surface rounded-lg shadow p-4 neon-glow-soft">
                    <button onClick={() => handleMonthChange(-1)} className="btn btn-secondary">
                      ← Previous Month
                    </button>
                    <h3 className="text-lg font-semibold text-text">
                      {currentMonth.toLocaleDateString('en-ZA', { month: 'long', year: 'numeric' })}
                    </h3>
                    <button onClick={() => handleMonthChange(1)} className="btn btn-secondary">
                      Next Month →
                    </button>
                  </div>
                  <div className="bg-surface rounded-lg shadow overflow-hidden">
                    <div className="grid grid-cols-7 gap-px bg-border">
                      {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                        <div key={day} className="bg-background p-3 text-center text-sm font-semibold text-textSecondary">
                          {day}
                        </div>
                      ))}
                      
                      {(() => {
                        const firstDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1);
                        const lastDay = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0);
                        const startPadding = firstDay.getDay();
                        const days = [];
                        
                        // Add empty cells for padding
                        for (let i = 0; i < startPadding; i++) {
                          days.push(<div key={`pad-${i}`} className="bg-background p-2 min-h-[100px]"></div>);
                        }
                        
                        // Add actual days
                        for (let d = 1; d <= lastDay.getDate(); d++) {
                          const date = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d);
                          const dateStr = `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
                          // Filter schedules using both session_date and session_date_iso for compatibility
                          const daySchedules = schedules.filter(s => {
                            const isDrivingAppointment = s.schedule_type === 'driving_appointment';
                            const matchesDate = s.session_date === dateStr || s.session_date_iso === dateStr;
                            return isDrivingAppointment && matchesDate;
                          });
                          const isToday = date.toDateString() === new Date().toDateString();
                          
                          days.push(
                            <div 
                              key={d} 
                              className={`bg-background p-2 min-h-[100px] hover:bg-secondary relative group ${isToday ? 'ring-2 ring-primary ring-inset' : ''}`}
                            >
                              <div className="flex items-center justify-between mb-1">
                                <div className="text-sm font-semibold text-text">{d}</div>
                                {/* Add Appointment Button */}
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setSelectedSlot({ date: dateStr, startTime: '08:00', endTime: null });
                                    setEditingSchedule(null);
                                    setIsModalOpen(true);
                                  }}
                                  className="bg-primary text-white p-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity hover:bg-primary/90"
                                  title="Add appointment"
                                >
                                  <Plus className="h-3 w-3" />
                                </button>
                              </div>
                              <div 
                                className="space-y-1 text-xs max-h-20 overflow-y-auto cursor-pointer"
                                onClick={() => {
                                  setSelectedDate(date);
                                  setCalendarViewMode('daily');
                                }}
                              >
                                {daySchedules.slice(0, 3).map(sch => (
                                  <div 
                                    key={sch.schedule_id} 
                                    className="bg-primary/10 text-primary p-1 rounded truncate hover:bg-primary/20 transition-colors" 
                                    title={`${sch.session_start_time} - ${sch.learner_name} (${sch.instructor_name})`}
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      const formatted = { ...sch, session_date: formatDateForInput(sch.session_date) };
                                      setEditingSchedule(formatted);
                                      setIsModalOpen(true);
                                    }}
                                  >
                                    <div className="flex items-center justify-between">
                                      <div className="text-xs font-semibold">{sch.session_start_time}</div>
                                      <div className={`w-2 h-2 rounded-full ${getInstructorColor(sch.instructor_name)} flex items-center justify-center text-white text-[6px] font-bold`}>
                                        {getInstructorCode(sch.instructor_name)}
                                      </div>
                                    </div>
                                    <div className="text-xs truncate">{sch.learner_name?.split(' ')[0]}</div>
                                    <div className="text-xs opacity-75 truncate">{sch.instructor_name?.split(' ')[0]}</div>
                                  </div>
                                ))}
                                {daySchedules.length > 3 && (
                                  <div className="text-textSecondary">+{daySchedules.length - 3} more</div>
                                )}
                              </div>
                            </div>
                          );
                        }
                        
                        return days;
                      })()}
                    </div>
                  </div>
                </>
              )}
              <CalendarComponent
                currentMonth={currentMonth}
                selectedDate={selectedDate}
                onMonthChange={handleMonthChange}
                onDateClick={handleDateClick}
                // For driving, we still show calendar days; per-day availability shading is neutral.
                getAvailabilityForDate={getAvailabilityForDate}
                getAvailabilityColor={getAvailabilityColor}
              />
            </>
          )}
        </div>
      )}

      {/* Schedule Form Modal */}
      <ScheduleForm
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        editingSchedule={editingSchedule}
        onSubmit={handleSubmit}
        timeSlots={TIME_SLOTS}
        selectedSlot={selectedSlot}
        scheduleType={activeWorkflow}
        instructors={instructors}
        maxCapacity={CAPACITY_LIMITS[activeWorkflow]}
        isSubmitting={isSubmitting}
      />
    </div>
  );
}
