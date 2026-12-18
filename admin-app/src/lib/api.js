import axios from 'axios';
import toast from 'react-hot-toast';
import {
  getAPIBaseURL,
  clearStoredServerIP,
  getStoredServerIP
} from '../utils/serverDiscovery';

// The session token issued by POST /api/auth/login. It is sent as a bearer
// token on every admin-facing request.
const AUTH_TOKEN_KEY = 'adminAuthToken';

export const getAuthToken = () => {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY) || null;
  } catch (error) {
    return null;
  }
};

export const setAuthToken = (token) => {
  try {
    if (token) {
      localStorage.setItem(AUTH_TOKEN_KEY, token);
    } else {
      localStorage.removeItem(AUTH_TOKEN_KEY);
    }
  } catch (error) {
    console.error('Error storing auth token:', error);
  }
};

// Get the dynamic API base URL
const getBaseURL = () => {
  const dynamicURL = getAPIBaseURL();
  return dynamicURL;
};

// Create axios instance with dynamic baseURL
const createAPIInstance = () => {
  const baseURL = getBaseURL();
  
  return axios.create({
    baseURL: baseURL,
    timeout: 30000, // Increased timeout for internal network use
    headers: {
      'Content-Type': 'application/json',
    },
  });
};

let api = createAPIInstance();


// Function to refresh API instance with new base URL
export const refreshAPIInstance = () => {
  api = createAPIInstance();
  // Reapply interceptors
  setupInterceptors();
};

// Setup interceptors
const setupInterceptors = () => {
  // Request interceptor - dynamically set base URL
  api.interceptors.request.use(
    (config) => {
      // Dynamically get the base URL on each request
      const dynamicBaseURL = getBaseURL();

      // If the stored IP exists, use absolute URL
      if (dynamicBaseURL.startsWith('http')) {
        // Already has full URL, just ensure the path is correct
        if (config.url && !config.url.startsWith('http')) {
          config.url = dynamicBaseURL + (config.url.startsWith('/') ? config.url : '/' + config.url);
        }
      }

      // Attach the session token to admin-facing requests.
      const token = getAuthToken();
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`;
      }

      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  // Response interceptor
  api.interceptors.response.use(
    (response) => {
      return response;
    },
    (error) => {
      const isAuthRequest = error.config?.url?.includes('/auth/');

      // Handle network/CORS errors (no response received)
      if (!error.response) {
        const storedIP = getStoredServerIP();

        if (storedIP) {
          toast.error(`Could not reach server at ${storedIP}. Switching to local connection...`);
          clearStoredServerIP();
          refreshAPIInstance();
        } else if (!isAuthRequest) {
          toast.error('Unable to reach the server. Please ensure it is running.');
        }

        return Promise.reject(error);
      }

      // Don't show toast errors for authentication endpoints - let the component handle them
      if (!isAuthRequest) {
        const message = error.response?.data?.message || error.message || 'An error occurred';
        toast.error(message);
      }

      // The session token is missing or no longer valid. Send the user back to
      // the login screen rather than leaving the app in a broken state.
      const status = error.response?.status;
      if (status === 401 || status === 403) {
        const currentPath = window.location.pathname;
        if (currentPath !== '/login') {
          setAuthToken(null);
          localStorage.removeItem('adminAuthenticated');
          localStorage.removeItem('adminUser');
          toast.error('Your session has ended. Please sign in again.');
          window.location.href = '/login';
        }
      }

      return Promise.reject(error);
    }
  );
};

// Initialize interceptors
setupInterceptors();

// API endpoints
export const endpoints = {
  // Authentication
  auth: {
    login: (credentials) => api.post('/auth/login', credentials),
    logout: () => api.post('/auth/logout'),
    profile: () => api.get('/auth/profile'),
  },

  // Sessions
  sessions: {
    getActive: () => api.get('/sessions/active'),
    ping: (username, deviceId) => api.post('/sessions/ping', { username, deviceId }),
    logout: (username, deviceId) => api.post('/sessions/logout', { username, deviceId }),
  },

  // Learners
  learners: {
    getAll: (params) => api.get('/learners', { params }),
    getById: (id) => api.get(`/learners/${id}`),
    create: (data) => api.post('/learners', data),
    update: (id, data) => api.put(`/learners/${id}`, data),
    delete: (id) => api.delete(`/learners/${id}`),
    search: (query) => api.get(`/learners/search?q=${query}`),
    
    // New learner differentiation endpoints
    getByType: (learnerType, params) => api.get(`/learners/type/${learnerType}`, { params }),
    getStats: () => api.get('/learners/stats/summary'),
    getByInstructor: (instructorId, params) => api.get(`/learners/by-instructor/${instructorId}`, { params }),
    updateProgress: (id, progressData) => api.patch(`/learners/${id}/progress`, progressData),
    getNeedsAttention: (params) => api.get('/learners/needs-attention', { params }),
    checkExpiry: () => api.post('/learners/check-expiry'),
    getExpiryInfo: (id) => api.get(`/learners/${id}/expiry-info`),
    // Fetched on demand for one learner at a time: the password is not part
    // of any list response.
    getCredentials: (id) => api.get(`/learners/${id}/credentials`),
  },

  // Instructors
  instructors: {
    getAll: () => api.get('/instructors'),
    getById: (id) => api.get(`/instructors/${id}`),
    create: (data) => api.post('/instructors', data),
    update: (id, data) => api.put(`/instructors/${id}`, data),
    delete: (id) => api.delete(`/instructors/${id}`),
    getByStatus: (status) => api.get(`/instructors/status/${status}`),
    search: (query) => api.get(`/instructors/search/${encodeURIComponent(query)}`),
    getStats: () => api.get('/instructors/stats/summary'),
    bulkUpdateStatus: (instructorIds, status) => api.patch('/instructors/bulk/status', { instructor_ids: instructorIds, status }),
    getByVehicleCode: (vehicleCode) => api.get(`/instructors/by-vehicle-code/${vehicleCode}`),
    getLicenseHierarchy: () => api.get('/instructors/license-hierarchy'),
  },

  // Schedules
  schedules: {
    getAll: (params) => api.get('/schedules', { params }),
    getById: (id) => api.get(`/schedules/${id}`),
    create: (data) => api.post('/schedules', data),
    update: (id, data) => api.put(`/schedules/${id}`, data),
    delete: (id) => api.delete(`/schedules/${id}`),
    getSlotAvailability: (date) => api.get(`/schedules/slot-availability?date=${date}`),
    getMonthlyAvailability: (year, month) => api.get(`/schedules/monthly-availability?year=${year}&month=${month}`),
    getByDate: (date) => api.get(`/schedules/date/${date}`),
    getByLearner: (learnerId) => api.get(`/schedules/learners/${learnerId}`),
    
    // New dual workflow endpoints
    getByType: (scheduleType, params) => api.get(`/schedules/type/${scheduleType}`, { params }),
    getCapacity: (date, startTime, endTime) => api.get(`/schedules/capacity/${date}/${startTime}/${endTime}`),
    getInstructorAvailability: (instructorId, date) => api.get(`/schedules/instructor-availability/${instructorId}/${date}`),
    updateStatus: (id, status, notes) => api.patch(`/schedules/${id}/status`, { status, notes }),
    getStats: (scheduleType) => api.get('/schedules/stats/summary', { params: scheduleType ? { schedule_type: scheduleType } : {} }),
    // Fresh scheduling endpoints
    getPolicy: () => api.get('/schedules/policy'),
    getSlots: (params) => api.get('/schedules/slots', { params }),
    addAttendee: (scheduleId, learnerId) => api.post(`/schedules/${scheduleId}/attendees`, { learner_id: learnerId }),
    removeAttendee: (scheduleId, learnerId) => api.delete(`/schedules/${scheduleId}/attendees/${learnerId}`),
  },

  // Questions — type/category required for update/delete (IDs are per-table, not global)
  questions: {
    getAll: () => api.get('/questions'),
    getById: (id) => api.get(`/questions/${id}`),
    create: (data) => api.post('/questions', data),
    update: (id, data, type) => api.put(`/questions/${type}/${id}`, data),
    delete: (id, type) => api.delete(`/questions/${type}/${id}`),
  },

  // Progress Tracking
  progress: {
    getAll: () => api.get('/progress-tracking'),
    getById: (id) => api.get(`/progress-tracking/${id}`),
    create: (data) => api.post('/progress-tracking', data),
    update: (id, data) => api.put(`/progress-tracking/${id}`, data),
    delete: (id) => api.delete(`/progress-tracking/${id}`),
    getDailyReport: (params) => api.get('/progress-tracking/reports/daily', { params }),
  },

  // Packages
  packages: {
    getAll: () => api.get('/packages'),
    getById: (id) => api.get(`/packages/${id}`),
    create: (data) => api.post('/packages', data),
    update: (id, data) => api.put(`/packages/${id}`, data),
    delete: (id) => api.delete(`/packages/${id}`),
  },

  // Learner Packages
  learnerPackages: {
    getAll: () => api.get('/learner-packages'),
    getById: (id) => api.get(`/learner-packages/${id}`),
    create: (data) => api.post('/learner-packages', data),
    update: (id, data) => api.put(`/learner-packages/${id}`, data),
    delete: (id) => api.delete(`/learner-packages/${id}`),
  },

  // Dashboard
  dashboard: {
    stats: () => api.get('/dashboard/stats'),
    hourlyActivity: () => api.get('/dashboard/hourly-activity'),
    performanceTrends: () => api.get('/dashboard/performance-trends'),
    engagementMetrics: () => api.get('/dashboard/engagement-metrics'),
    activeSessions: () => api.get('/dashboard/active-sessions'),
    // Aggregate count of active admin devices. This one is reachable without
    // a session, because the login screen needs it to assign an admin number.
    activeAdminCount: () => api.get('/dashboard/active-admin-count'),
    totalLearners: () => api.get('/dashboard/total'),
    activePackages: () => api.get('/dashboard/packages/active/count'),
  },

  // User Profiles
  profiles: {
    getAll: () => api.get('/user-profiles'),
    getById: (id) => api.get(`/user-profiles/${id}`),
    update: (id, data) => api.put(`/user-profiles/${id}`, data),
  },

  // Settings
  settings: {
    getAll: () => api.get('/settings'),
    update: (data) => api.put('/settings', data),
    getSystemPerformance: () => api.get('/settings/system-performance'),
    getSystemHealth: () => api.get('/settings/system-health'),
    getSystemConfig: () => api.get('/settings/system-config'),
    getPerformanceMetrics: () => api.get('/settings/performance-metrics'),
    getSystemLogs: (params) => api.get('/settings/system-logs', { params }),
    performMaintenance: (action, params) => api.post('/settings/maintenance', { action, params }),
    getArchiveStats: () => api.get('/settings/archive-stats'),
    performArchive: (type) => api.post('/settings/archive', { type }),
  },

  // NEW ENHANCED TABLES - Vehicle Management
  vehicles: {
    getAll: (params) => api.get('/vehicles', { params }),
    getById: (id) => api.get(`/vehicles/${id}`),
    create: (data) => api.post('/vehicles', data),
    update: (id, data) => api.put(`/vehicles/${id}`, data),
    delete: (id) => api.delete(`/vehicles/${id}`),
    getStats: () => api.get('/vehicles/stats'),
    getMaintenanceDue: () => api.get('/vehicles/maintenance-due'),
  },

  dailyVehicleLogs: {
    getAll: (params) => api.get('/daily-vehicle-logs', { params }),
    getById: (id) => api.get(`/daily-vehicle-logs/${id}`),
    create: (data) => api.post('/daily-vehicle-logs', data),
    update: (id, data) => api.put(`/daily-vehicle-logs/${id}`, data),
    delete: (id) => api.delete(`/daily-vehicle-logs/${id}`),
    getByDate: (date) => api.get(`/daily-vehicle-logs/date/${date}`),
    getByVehicle: (vehicleId) => api.get(`/daily-vehicle-logs/vehicle/${vehicleId}`),
    closeLog: (id, data) => api.patch(`/daily-vehicle-logs/${id}/close`, data),
  },

  vehicleMaintenance: {
    getAll: (params) => api.get('/vehicle-maintenance', { params }),
    getById: (id) => api.get(`/vehicle-maintenance/${id}`),
    create: (data) => api.post('/vehicle-maintenance', data),
    update: (id, data) => api.put(`/vehicle-maintenance/${id}`, data),
    delete: (id) => api.delete(`/vehicle-maintenance/${id}`),
    getByVehicle: (vehicleId) => api.get(`/vehicle-maintenance/vehicle/${vehicleId}`),
    getUpcoming: () => api.get('/vehicle-maintenance/upcoming'),
  },

  // Financial Management
  enrollments: {
    getAll: (params) => api.get('/enrollments', { params }),
    getById: (id) => api.get(`/enrollments/${id}`),
    create: (data) => api.post('/enrollments', data),
    update: (id, data) => api.put(`/enrollments/${id}`, data),
    delete: (id) => api.delete(`/enrollments/${id}`),
    getByLearner: (learnerId) => api.get(`/enrollments/learner/${learnerId}`),
    getOutstanding: () => api.get('/enrollments/outstanding'),
    getStats: () => api.get('/enrollments/stats'),
  },

  payments: {
    getAll: (params) => api.get('/payments', { params }),
    getById: (id) => api.get(`/payments/${id}`),
    create: (data) => api.post('/payments', data),
    update: (id, data) => api.put(`/payments/${id}`, data),
    delete: (id) => api.delete(`/payments/${id}`),
    getByLearner: (learnerId) => api.get(`/payments/learner/${learnerId}`),
    getByDate: (date) => api.get(`/payments/date/${date}`),
    getDailySummary: (date) => api.get(`/payments/daily-summary/${date}`),
    generateReceipt: (id) => api.get(`/payments/${id}/receipt`),
    getNextReceiptNumber: (enrollmentId) => api.get(`/payments/next-receipt-number?enrollment_id=${enrollmentId}`),
  },

  dailyCashup: {
    getAll: (params) => api.get('/daily-cashup', { params }),
    getById: (id) => api.get(`/daily-cashup/${id}`),
    create: (data) => api.post('/daily-cashup', data),
    update: (id, data) => api.put(`/daily-cashup/${id}`, data),
    delete: (id) => api.delete(`/daily-cashup/${id}`),
    getByDate: (date) => api.get(`/daily-cashup/date/${date}`),
    reconcile: (id, data) => api.patch(`/daily-cashup/${id}/reconcile`, data),
    getVariance: (date) => api.get(`/daily-cashup/variance/${date}`),
  },

  // Enhanced Lesson Tracking
  lessonDetails: {
    getAll: (params) => api.get('/lesson-details', { params }),
    getById: (id) => api.get(`/lesson-details/${id}`),
    create: (data) => api.post('/lesson-details', data),
    update: (id, data) => api.put(`/lesson-details/${id}`, data),
    delete: (id) => api.delete(`/lesson-details/${id}`),
    getBySchedule: (scheduleId) => api.get(`/lesson-details/schedule/${scheduleId}`),
    getByEnrollment: (enrollmentId) => api.get(`/lesson-details/enrollment/${enrollmentId}`),
    uploadSignature: (id, type, file) => api.post(`/lesson-details/${id}/signature/${type}`, file),
  },

  // Learners License Tracking
  learnersLicenseInfo: {
    getAll: (params) => api.get('/learners-license-info', { params }),
    getById: (id) => api.get(`/learners-license-info/${id}`),
    create: (data) => api.post('/learners-license-info', data),
    update: (id, data) => api.put(`/learners-license-info/${id}`, data),
    delete: (id) => api.delete(`/learners-license-info/${id}`),
    getByLearner: (learnerId) => api.get(`/learners-license-info/learner/${learnerId}`),
    getExpiring: (days = 30) => api.get(`/learners-license-info/expiring/${days}`),
    getExpired: () => api.get('/learners-license-info/expired'),
  },

  // Test Booking & Results
  testBookings: {
    getAll: (params) => api.get('/test-bookings', { params }),
    getOptions: () => api.get('/test-bookings/options'),
    getById: (id) => api.get(`/test-bookings/${id}`),
    create: (data) => api.post('/test-bookings', data),
    update: (id, data) => api.put(`/test-bookings/${id}`, data),
    delete: (id) => api.delete(`/test-bookings/${id}`),
    getByLearner: (learnerId) => api.get(`/test-bookings/learner/${learnerId}`),
    getByDate: (date) => api.get(`/test-bookings/date/${date}`),
    approve: (id, data) => api.patch(`/test-bookings/${id}/approve`, data),
    updateResult: (id, data) => api.patch(`/test-bookings/${id}/result`, data),
    getPendingApproval: () => api.get('/test-bookings/pending-approval'),
  },

  // Notifications & Communication
  notifications: {
    getAll: (params) => api.get('/notifications', { params }),
    getById: (id) => api.get(`/notifications/${id}`),
    create: (data) => api.post('/notifications', data),
    update: (id, data) => api.put(`/notifications/${id}`, data),
    delete: (id) => api.delete(`/notifications/${id}`),
    getByLearner: (learnerId) => api.get(`/notifications/learner/${learnerId}`),
    getByType: (type) => api.get(`/notifications/type/${type}`),
    send: (data) => api.post('/notifications/send', data),
    getFailed: () => api.get('/notifications/failed'),
    retry: (id) => api.post(`/notifications/${id}/retry`),
  },

  // Pricing Configuration
  coursePricing: {
    getAll: (params) => api.get('/course-pricing', { params }),
    getById: (id) => api.get(`/course-pricing/${id}`),
    create: (data) => api.post('/course-pricing', data),
    update: (id, data) => api.put(`/course-pricing/${id}`, data),
    delete: (id) => api.delete(`/course-pricing/${id}`),
    getByLicenseCode: (code) => api.get(`/course-pricing/license/${code}`),
    getActive: () => api.get('/course-pricing/active'),
  },

  lessonPricing: {
    getAll: (params) => api.get('/lesson-pricing', { params }),
    getById: (id) => api.get(`/lesson-pricing/${id}`),
    create: (data) => api.post('/lesson-pricing', data),
    update: (id, data) => api.put(`/lesson-pricing/${id}`, data),
    delete: (id) => api.delete(`/lesson-pricing/${id}`),
    getByLicenseCode: (code) => api.get(`/lesson-pricing/license/${code}`),
    getActive: () => api.get('/lesson-pricing/active'),
  },

  specialCourses: {
    getAll: (params) => api.get('/special-courses', { params }),
    getById: (id) => api.get(`/special-courses/${id}`),
    create: (data) => api.post('/special-courses', data),
    update: (id, data) => api.put(`/special-courses/${id}`, data),
    delete: (id) => api.delete(`/special-courses/${id}`),
    getActive: () => api.get('/special-courses/active'),
  },

  // Dashboard Views
  dashboardViews: {
    dailyVehicleUtilization: (params) => api.get('/dashboard/vehicle-utilization', { params }),
    outstandingBalances: () => api.get('/dashboard/outstanding-balances'),
    expiringLicenses: (days = 30) => api.get(`/dashboard/expiring-licenses/${days}`),
    dailyCashSummary: (params) => api.get('/dashboard/cash-summary', { params }),
    instructorDailySchedule: (date) => api.get(`/dashboard/instructor-schedule/${date}`),
    vehiclesDueMaintenance: () => api.get('/dashboard/vehicles-due-maintenance'),
    receptionistDailyChecklist: () => api.get('/dashboard/receptionist-checklist'),
    getKPIs: (params) => api.get('/dashboard/kpis', { params }),
  },

};

export default api;
