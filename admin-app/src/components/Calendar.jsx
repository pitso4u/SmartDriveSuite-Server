import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

const Calendar = ({ 
  currentMonth, 
  selectedDate, 
  onMonthChange, 
  onDateClick, 
  getAvailabilityForDate, 
  getAvailabilityColor 
}) => {
  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();
    
    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  return (
    <div className="bg-white rounded-lg shadow p-6">
      {/* Calendar Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={() => onMonthChange(-1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>
        <h2 className="text-xl font-semibold">
          {currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </h2>
        <button
          onClick={() => onMonthChange(1)}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </div>

      {/* Calendar Grid */}
      <div className="grid grid-cols-7 gap-1">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} className="p-2 text-center text-sm font-medium text-gray-500">
            {day}
          </div>
        ))}
        {getDaysInMonth(currentMonth).map((date, index) => (
          <div
            key={index}
            className={`p-2 min-h-[80px] border border-gray-200 transition-colors ${
              date ? 'cursor-pointer hover:bg-gray-50' : ''
            } ${
              date && date.toDateString() === selectedDate.toDateString()
                ? 'bg-blue-50 border-blue-300'
                : ''
            }`}
            onClick={() => date && onDateClick(date)}
          >
            {date && (
              <>
                <div className="text-sm font-medium mb-1">{date.getDate()}</div>
                {(() => {
                  const availability = getAvailabilityForDate(date);
                  return (
                    <div className={`text-xs px-1 py-0.5 rounded ${getAvailabilityColor(availability.available, availability.total)}`}>
                      {availability.available}/{availability.total}
                    </div>
                  );
                })()}
              </>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default Calendar;
