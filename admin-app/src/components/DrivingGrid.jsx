import React from 'react';

function toMinutes(hhmm) {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
}

function toHHMM(mins) {
  const h = Math.floor(mins / 60);
  const m = String(mins % 60).padStart(2, '0');
  return `${String(h).padStart(2, '0')}:${m}`;
}

export default function DrivingGrid({
  date,
  instructors = [],
  schedules = [],
  onBookSlot,
  onEditBooking,
  onDeleteBooking,
  onMoveBooking,
}) {
  const start = 7 * 60; // 07:00
  const closeHour = Number((typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.VITE_DRIVERS_CLOSE_HOUR) || 18);
  const end = (closeHour === 19 ? 19 : 18) * 60; // 18:00 default
  const step = 30;
  const rows = [];
  for (let t = start; t < end; t += step) rows.push(t);

  const drivingForDay = schedules.filter((s) => {
    const d = s.session_date_iso || s.session_date;
    return s.schedule_type === 'driving_appointment' && String(d).startsWith(date);
  });

  const bookingAtStart = (instructorId, slotStart) => {
    return drivingForDay.find((s) => {
      if (!s.instructor_id || String(s.instructor_id) !== String(instructorId)) return false;
      const sStart = toMinutes(s.session_start_time);
      return sStart === slotStart;
    });
  };

  const coveredByEarlier = (instructorId, slotStart) => {
    return drivingForDay.some((s) => {
      if (!s.instructor_id || String(s.instructor_id) !== String(instructorId)) return false;
      const sStart = toMinutes(s.session_start_time);
      const sEnd = toMinutes(s.session_end_time);
      return sStart < slotStart && sEnd > slotStart; // spans into this slot
    });
  };

  const handleEmptyClick = (instructorId, slotStart) => {
    if (!onBookSlot) return;
    onBookSlot({
      date,
      instructor_id: instructorId,
      session_start_time: toHHMM(slotStart),
      duration_minutes: 60, // default to 1 hour; can be changed in form
    });
  };

  const handleDragStart = (ev, booking) => {
    ev.dataTransfer.setData('application/json', JSON.stringify({
      schedule_id: booking.schedule_id,
      duration: toMinutes(booking.session_end_time) - toMinutes(booking.session_start_time),
    }));
  };

  const handleDrop = (ev, instructorId, slotStart) => {
    ev.preventDefault();
    if (!onMoveBooking) return;
    try {
      const data = JSON.parse(ev.dataTransfer.getData('application/json'));
      onMoveBooking({
        schedule_id: data.schedule_id,
        date,
        instructor_id: instructorId,
        session_start_time: toHHMM(slotStart),
        session_end_time: toHHMM(slotStart + (data.duration || 60)),
      });
    } catch {
      // Ignore malformed drag payloads from outside the grid.
    }
  };

  return (
    <div className="bg-surface rounded-lg shadow overflow-hidden border border-border">
      <div className="p-2 text-xs text-textSecondary">
        Tip: A learner cannot be double-booked across learner and driving at the same time. Instructors cannot have overlapping bookings.
      </div>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-border">
          <thead className="bg-background">
            <tr>
              <th className="px-4 py-2 text-left text-xs font-semibold text-textSecondary w-24">Time</th>
              {instructors.map((i) => (
                <th key={i.instructor_id} className="px-4 py-2 text-left text-xs font-semibold text-textSecondary">
                  {i.instructor_name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="bg-surface divide-y divide-border">
            {rows.map((t) => (
              <tr key={t}>
                <td className="px-4 py-2 text-xs text-textSecondary w-24">{toHHMM(t)}</td>
                {instructors.map((i) => {
                  // If a booking from an earlier slot spans into this one, skip cell (rowSpan from earlier will cover it)
                  if (coveredByEarlier(i.instructor_id, t)) {
                    return null;
                  }
                  const startBooking = bookingAtStart(i.instructor_id, t);
                  if (startBooking) {
                    const dur = toMinutes(startBooking.session_end_time) - toMinutes(startBooking.session_start_time);
                    const isHour = dur >= 60;
                    const span = Math.max(1, Math.round(dur / step));
                    return (
                      <td key={i.instructor_id} rowSpan={span} className={`px-3 py-2 text-sm ${isHour ? 'bg-blue-100' : 'bg-blue-50'} text-text`} draggable onDragStart={(e) => handleDragStart(e, startBooking)}>
                        <div className="truncate">
                          {startBooking.learner_name || `Learner #${startBooking.learner_id}`}
                        </div>
                        <div className="text-xs text-textSecondary">
                          {startBooking.session_start_time} - {startBooking.session_end_time}
                        </div>
                        <div className="mt-1 flex gap-2 text-xs">
                          <button className="underline" onClick={() => onEditBooking && onEditBooking(startBooking)}>Edit</button>
                          <button className="text-red-600 underline" onClick={() => onDeleteBooking && onDeleteBooking(startBooking.schedule_id)}>Delete</button>
                        </div>
                      </td>
                    );
                  }
                  return (
                    <td
                      key={i.instructor_id}
                      className="px-3 py-2 text-sm hover:bg-background cursor-pointer"
                      onClick={() => handleEmptyClick(i.instructor_id, t)}
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => handleDrop(e, i.instructor_id, t)}
                      title="Click to add 1h slot"
                    >
                      <span className="text-textSecondary text-xs">Empty</span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="p-2 text-xs text-textSecondary border-t border-border">
        Legend: 30m = light blue, 1h+ = darker blue. Click an empty cell to book a 30m slot (adjust in form).
      </div>
    </div>
  );
}


