import React from 'react';
import { Users, Clock } from 'lucide-react';

const TimeSlotDisplay = ({ 
  selectedDate, 
  timeSlots, 
  schedules, 
  maxLearnersPerSlot, 
  onBookSlot,
  slotAvailability 
}) => {
  const getLearnersForSlot = (date, timeSlot) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    const dateStr = `${y}-${m}-${d}`;
    return schedules.filter(s => 
      (s.session_date_iso || s.session_date) === dateStr && 
      s.session_start_time === timeSlot.startTime && 
      s.session_end_time === timeSlot.endTime
    );
  };

  if (!selectedDate) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center text-gray-500">
          <Clock className="h-12 w-12 mx-auto mb-4 text-gray-300" />
          <p>Select a date to view time slots</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold">Time Slots</h3>
        <div className="flex items-center gap-2">
          <span className="text-xs text-gray-500">Date:</span>
          <input
            type="date"
            value={`${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`}
            onChange={() => { /* handled by parent via calendar; informational only */ }}
            className="input h-8"
            readOnly
          />
        </div>
      </div>
      
             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
         {timeSlots.map(slot => {
          const dateStr = `${selectedDate.getFullYear()}-${String(selectedDate.getMonth()+1).padStart(2,'0')}-${String(selectedDate.getDate()).padStart(2,'0')}`;
           console.log('TimeSlotDisplay - slotAvailability for date:', dateStr, slotAvailability[dateStr]); // Debug log
           const apiSlotData = Array.isArray(slotAvailability[dateStr]) ? 
             slotAvailability[dateStr].find(s => 
               s.start_time === slot.startTime && s.end_time === slot.endTime
             ) : null;
           
          // Use API data if available, otherwise fall back to local calculation
          const rawSlotLearners = apiSlotData ? 
            (apiSlotData.learners || []).map(name => ({ learner_name: name })) : 
            getLearnersForSlot(selectedDate, slot);

          // De-duplicate by learner_id/name to avoid double rendering
          const dedup = [];
          const seen = new Set();
          for (const l of rawSlotLearners) {
            const key = `${l.learner_id || ''}|${l.learner_name}`;
            if (!seen.has(key)) {
              seen.add(key);
              dedup.push(l);
            }
          }
          const slotLearners = dedup;
           
          const available = apiSlotData && typeof apiSlotData.booked_count === 'number'
            ? (apiSlotData.max_capacity - apiSlotData.booked_count)
            : (maxLearnersPerSlot - slotLearners.length);
          
          const availabilityColor = available === 0 ? 'border-red-200 bg-red-50' : 
                                  available < 5 ? 'border-yellow-200 bg-yellow-50' : 
                                  'border-green-200 bg-green-50';
          
          return (
            <div key={slot.id} className={`border rounded-lg p-4 ${availabilityColor} transition-colors`}>
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-sm">{slot.label}</h4>
                <span className={`text-xs px-2 py-1 rounded-full ${
                  available === 0 ? 'bg-red-100 text-red-800' :
                  available < 5 ? 'bg-yellow-100 text-yellow-800' :
                  'bg-green-100 text-green-800'
                }`}>
                  {available}/{maxLearnersPerSlot}
                </span>
              </div>
              
              <div className="space-y-1 mb-3">
                {slotLearners.map((schedule, index) => (
                  <div key={index} className="text-xs text-gray-600 flex items-center">
                    <Users className="h-3 w-3 mr-1" />
                    {schedule.learner_name}
                  </div>
                ))}
                {slotLearners.length === 0 && (
                  <div className="text-xs text-gray-400 italic">No learners scheduled</div>
                )}
              </div>
              
              {available > 0 && (
                <button
                  onClick={() => onBookSlot(slot)}
                  className="w-full text-xs btn btn-primary btn-sm"
                >
                  Book Slot
                </button>
              )}
              
              {available === 0 && (
                <div className="text-xs text-red-600 font-medium text-center">
                  Fully Booked
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default TimeSlotDisplay;
