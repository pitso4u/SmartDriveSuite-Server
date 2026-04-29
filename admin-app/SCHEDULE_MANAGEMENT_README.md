# Schedule Management System - React Implementation

## Overview

This document describes the comprehensive React-based schedule management system that has been converted from the original JavaFX implementation. The system provides advanced scheduling capabilities for a driving school, including calendar views, time slot management, and real-time availability tracking.

## Features Implemented

### 1. Dual View Modes

#### Table View
- **Traditional data table** displaying all schedules
- **Search functionality** by learner name or instructor name
- **CRUD operations**: Create, Read, Update, Delete schedules
- **Real-time filtering** with instant search results
- **Responsive design** with horizontal scrolling for mobile devices

#### Calendar View
- **Interactive monthly calendar** with navigation controls
- **Visual availability indicators** showing slot availability per day
- **Color-coded availability**:
  - 🟢 Green: High availability (>50% slots available)
  - 🟡 Yellow: Medium availability (25-50% slots available)
  - 🔴 Red: Low availability (<25% slots available)
- **Click-to-select dates** for detailed time slot viewing

### 2. Time Slot Management

#### Fixed Time Slots
The system uses 4 predefined 2-hour time slots per day:
- **Morning 1**: 8:00 AM - 10:00 AM
- **Morning 2**: 10:00 AM - 12:00 PM
- **Afternoon 1**: 2:00 PM - 4:00 PM
- **Afternoon 2**: 4:00 PM - 6:00 PM

#### Capacity Management
- **Maximum 20 learners** per time slot
- **Real-time availability tracking**
- **Visual indicators** for slot status:
  - 🟢 Available (15+ slots free)
  - 🟡 Limited (5-15 slots free)
  - 🔴 Full (<5 slots free)

### 3. Advanced Scheduling Features

#### Smart Booking System
- **One-click booking** from calendar view
- **Automatic time slot selection** when booking from calendar
- **Learner dropdown** with search functionality
- **Date validation** preventing past date bookings

#### Form Validation
- **Required field validation**
- **Date range validation** (no past dates)
- **Time slot availability checking**
- **Learner information display** during booking

### 4. Data Management

#### Schedule Entity Structure
```typescript
interface Schedule {
  schedule_id: number;
  learner_id: number;
  learner_name: string;
  session_date: string; // ISO date format
  session_start_time: string; // HH:mm format
  session_end_time: string;   // HH:mm format
  lesson_type: 'Theory' | 'Practical' | 'Assessment';
  status: 'Scheduled' | 'Completed' | 'Cancelled' | 'Rescheduled';
}
```

#### API Integration
- **RESTful API endpoints** for all CRUD operations
- **Real-time data synchronization**
- **Error handling** with user-friendly messages
- **Loading states** for better UX

## Component Architecture

### Core Components

#### 1. Schedules.jsx (Main Component)
- **State management** for schedules, view modes, and UI state
- **API integration** and data fetching
- **View mode switching** between table and calendar
- **Event handling** for all user interactions

#### 2. Calendar.jsx
- **Monthly calendar grid** with navigation
- **Date selection** and availability display
- **Responsive design** for mobile devices
- **Accessibility features** with keyboard navigation

#### 3. TimeSlotDisplay.jsx
- **Time slot cards** showing availability and learners
- **Booking buttons** for available slots
- **Learner lists** for each time slot
- **Visual status indicators**

#### 4. ScheduleForm.jsx
- **Comprehensive booking form** with validation
- **Learner selection** with dropdown
- **Date and time picker** integration
- **Real-time form validation**

### Component Communication

```mermaid
graph TD
    A[Schedules.jsx] --> B[Calendar.jsx]
    A --> C[TimeSlotDisplay.jsx]
    A --> D[ScheduleForm.jsx]
    B --> A[Date Selection Events]
    C --> A[Booking Events]
    D --> A[Form Submission]
```

## Business Logic Implementation

### Availability Calculation
```javascript
const getAvailabilityForDate = (date) => {
  const daySchedules = schedules.filter(s => s.session_date === dateStr);
  let bookedSlots = 0;
  
  TIME_SLOTS.forEach(slot => {
    const slotSchedules = daySchedules.filter(s => 
      s.session_start_time === slot.startTime && 
      s.session_end_time === slot.endTime
    );
    bookedSlots += slotSchedules.length;
  });
  
  return { available: 80 - bookedSlots, total: 80 };
};
```

### Color Coding Logic
```javascript
const getAvailabilityColor = (available, total) => {
  const percentage = (available / total) * 100;
  if (percentage < 25) return 'bg-red-100 text-red-800';
  if (percentage < 50) return 'bg-yellow-100 text-yellow-800';
  return 'bg-green-100 text-green-800';
};
```

## API Endpoints

### Schedule Management
- `GET /api/schedules` - Fetch all schedules
- `POST /api/schedules` - Create new schedule
- `PUT /api/schedules/:id` - Update schedule
- `DELETE /api/schedules/:id` - Delete schedule
- `GET /api/schedules/slot-availability?date=YYYY-MM-DD` - Get slot availability

### Learner Management
- `GET /api/learners` - Fetch all learners
- `GET /api/learners/:id` - Get specific learner

## Key Differences from JavaFX Version

### 1. State Management
- **React Hooks** instead of JavaFX properties
- **Centralized state** in main component
- **Prop drilling** for component communication

### 2. UI Updates
- **Automatic re-rendering** vs manual JavaFX node updates
- **Declarative UI** vs imperative JavaFX updates
- **Component-based architecture** vs monolithic JavaFX controllers

### 3. Event Handling
- **React synthetic events** vs JavaFX ActionEvents
- **Functional event handlers** vs JavaFX event methods
- **Async/await** for API calls vs JavaFX background tasks

### 4. Navigation
- **Single-page application** vs JavaFX screen management
- **Component switching** vs JavaFX scene changes
- **URL-based routing** (future enhancement)

## Performance Optimizations

### 1. Efficient Rendering
- **React.memo** for component memoization
- **useCallback** for stable function references
- **useMemo** for expensive calculations

### 2. Data Management
- **Local state caching** to reduce API calls
- **Optimistic updates** for better UX
- **Error boundaries** for graceful error handling

### 3. UI Performance
- **Virtualized lists** for large datasets (future enhancement)
- **Lazy loading** for calendar months
- **Debounced search** for better performance

## Future Enhancements

### Phase 2 Features
- **Auto-scheduling** for 5 consecutive days
- **Bulk operations** for multiple schedules
- **Advanced reporting** and analytics
- **Email notifications** for schedule changes

### Phase 3 Features
- **Real-time updates** with WebSocket
- **Mobile app** with React Native
- **Advanced calendar features** (recurring schedules)
- **Integration** with external calendar systems

### Phase 4 Features
- **AI-powered scheduling** optimization
- **Predictive analytics** for demand forecasting
- **Multi-location support**
- **Advanced user permissions**

## Technical Stack

### Frontend
- **React 18** with functional components and hooks
- **Tailwind CSS** for styling
- **Lucide React** for icons
- **React Hot Toast** for notifications
- **Axios** for API communication

### Backend Integration
- **Node.js/Express** API server
- **PostgreSQL** database
- **RESTful API** design
- **JWT authentication**

## Getting Started

### Prerequisites
- Node.js 16+ and npm
- PostgreSQL database
- Backend API server running

### Installation
```bash
cd Server/admin-app
npm install
npm run dev
```

### Environment Variables
```env
VITE_API_BASE_URL=http://localhost:3000/api
```

## Usage Guide

### Creating a Schedule
1. Navigate to the Schedules page
2. Click "Add Schedule" or use Calendar view
3. Select learner from dropdown
4. Choose date and time slots
5. Set lesson type and status
6. Click "Create Schedule"

### Using Calendar View
1. Switch to "Calendar View"
2. Navigate months using arrow buttons
3. Click on any date to view time slots
4. Click "Book Slot" on available time slots
5. Fill in booking form and submit

### Managing Existing Schedules
1. Use table view for bulk operations
2. Search for specific schedules
3. Click edit/delete icons for individual schedules
4. Use calendar view for visual management

## Troubleshooting

### Common Issues
1. **API Connection Errors**: Check backend server status
2. **Date Format Issues**: Ensure ISO date format (YYYY-MM-DD)
3. **Time Slot Conflicts**: Verify slot availability before booking
4. **Performance Issues**: Check for large datasets and optimize queries

### Debug Mode
Enable debug logging by setting:
```javascript
localStorage.setItem('debug', 'true');
```

## Contributing

### Code Style
- Use functional components with hooks
- Follow React best practices
- Maintain component separation
- Add proper TypeScript types (future)

### Testing
- Unit tests for utility functions
- Component tests with React Testing Library
- Integration tests for API calls
- E2E tests for critical user flows

## License

This project is part of the MasterCreatorSDTS system and follows the same licensing terms.

---

*This React implementation successfully modernizes the JavaFX schedule management system while maintaining all core functionality and adding significant improvements in user experience and maintainability.*
