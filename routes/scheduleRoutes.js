const express = require('express');
const router = express.Router();
const { query } = require('../db');

router.use(express.json());

// Middleware for logging requests
router.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
    next();
});

// GET all schedules
router.get('/', async (req, res) => {
    try {
        const { schedule_type, status, instructor_id } = req.query;
        console.log('Fetching schedules with filters:', { schedule_type, status, instructor_id });
        
        let whereClause = '';
        let queryParams = [];
        let paramIndex = 1;
        
        // Build dynamic WHERE clause based on query parameters
        const conditions = [];
        
        if (schedule_type) {
            conditions.push(`s.schedule_type = $${paramIndex}`);
            queryParams.push(schedule_type);
            paramIndex++;
        }
        
        if (status) {
            conditions.push(`s.status = $${paramIndex}`);
            queryParams.push(status);
            paramIndex++;
        }
        
        if (instructor_id) {
            conditions.push(`s.instructor_id = $${paramIndex}`);
            queryParams.push(instructor_id);
            paramIndex++;
        }
        
        if (conditions.length > 0) {
            whereClause = 'WHERE ' + conditions.join(' AND ');
        }
        
        const result = await query(`
            SELECT 
                s.schedule_id, s.learner_id, l.full_name as learner_name, 
                s.session_date, s.session_start_time, s.session_end_time,
                s.schedule_type, s.instructor_id, i.instructor_name,
                s.lesson_type, s.status, s.max_capacity,
                COUNT(*) OVER (
                    PARTITION BY s.session_date, s.session_start_time, s.session_end_time, s.schedule_type
                ) AS current_bookings,
                s.notes, s.created_at, s.updated_at
            FROM schedule s
            JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN instructors i ON s.instructor_id = i.instructor_id
            ${whereClause}
            ORDER BY s.session_date, s.session_start_time
        `, queryParams);
        
        const formattedResult = result.rows.map(schedule => {
            // Handle date formatting safely
            let formattedDate = 'Invalid Date';
            try {
                if (schedule.session_date) {
                    const date = new Date(schedule.session_date);
                    if (!isNaN(date.getTime())) {
                        formattedDate = date.toLocaleDateString('en-GB'); // Format as dd/MM/yyyy
                    } else {
                        // If it's already a string in YYYY-MM-DD format, convert it
                        if (typeof schedule.session_date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(schedule.session_date)) {
                            const parts = schedule.session_date.split('T')[0].split('-');
                            formattedDate = `${parts[2]}/${parts[1]}/${parts[0]}`;
                        }
                    }
                }
            } catch (error) {
                console.warn('Error formatting date:', schedule.session_date, error);
                formattedDate = 'Invalid Date';
            }

            return {
                schedule_id: schedule.schedule_id,
                learner_id: schedule.learner_id,
                learner_name: schedule.learner_name,
                session_date: formattedDate,
                session_start_time: schedule.session_start_time,
                session_end_time: schedule.session_end_time,
                schedule_type: schedule.schedule_type || 'learner_license',
                instructor_id: schedule.instructor_id,
                instructor_name: schedule.instructor_name,
                lesson_type: schedule.lesson_type || 'Theory',
                status: schedule.status || 'Scheduled',
                max_capacity: schedule.schedule_type === 'learner_license' ? 30 : (schedule.max_capacity || 1),
                current_bookings: parseInt(schedule.current_bookings || 1),
                notes: schedule.notes,
                created_at: schedule.created_at,
                updated_at: schedule.updated_at
            };
        });

        console.log(`Fetched ${formattedResult.length} schedules.`);
        res.status(200).json(formattedResult);
    } catch (error) {
        console.error('Error fetching schedules:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET scheduling policy (hours, capacities, fixed slots)
router.get('/policy', async (req, res) => {
    try {
        const policy = {
            learners_license: {
                capacity: 30,
                duration_minutes: 120,
                slots_mon_fri: [
                    { start: '08:00', end: '10:00' },
                    { start: '10:00', end: '12:00' },
                    { start: '14:00', end: '16:00' },
                    { start: '16:00', end: '18:00' }
                ],
                slots_sat: [
                    { start: '08:00', end: '10:00' },
                    { start: '10:00', end: '12:00' },
                    { start: '14:00', end: '16:00' }
                ]
            },
            drivers_license: {
                capacity: 1,
                durations: [30, 60],
                window: { open: '07:00', close: process.env.DRIVERS_CLOSE_HOUR === '19' ? '19:00' : '18:00' },
                step_minutes: 30
            },
            other_program: {
                capacity: 30,
                duration_minutes: 120
            }
        };

        res.status(200).json({ success: true, data: policy });
    } catch (e) {
        res.status(500).json({ success: false, message: 'Failed to load policy', error: e.message });
    }
});

// GET generated slots for a date/type
// Query: type (learners_license|drivers_license|other_program), date, duration_minutes?, instructor_id?, vehicle_id?
router.get('/slots', async (req, res) => {
    try {
        const { type, date, duration_minutes, instructor_id, vehicle_id } = req.query;
        if (!type || !date) {
            return res.status(400).json({ success: false, message: 'type and date are required' });
        }

        // Helper: parse time to minutes
        const toMin = t => {
            const [h, m] = t.split(':').map(Number);
            return h * 60 + m;
        };
        const toHHMM = m => {
            const h = Math.floor(m / 60);
            const mm = String(m % 60).padStart(2, '0');
            return `${String(h).padStart(2, '0')}:${mm}`;
        };

        let slots = [];

        if (type === 'learners_license' || type === 'other_program') {
            // Fixed blocks depending on weekday
            const d = new Date(date);
            const dow = d.getDay(); // 0 Sun .. 6 Sat
            const fixed = dow === 6
                ? [ ['08:00','10:00'], ['10:00','12:00'], ['14:00','16:00'] ]
                : [ ['08:00','10:00'], ['10:00','12:00'], ['14:00','16:00'], ['16:00','18:00'] ];

            // Capacity check per block
            const results = await Promise.all(fixed.map(([start,end]) => query(
                `SELECT COUNT(*) as cnt FROM schedule WHERE session_date=$1 AND session_start_time=$2 AND session_end_time=$3`,
                [date, start, end]
            )));

            slots = fixed.map(([start,end], i) => ({ start_time: start, end_time: end, available: Math.max(0, 30 - parseInt(results[i].rows[0].cnt)) }));
            slots = slots.filter(s => s.available > 0);
        } else if (type === 'drivers_license') {
            const dur = parseInt(duration_minutes || '30');
            if (![30,60].includes(dur)) return res.status(400).json({ success:false, message:'duration_minutes must be 30 or 60' });
            const open = toMin('07:00');
            const close = toMin(process.env.DRIVERS_CLOSE_HOUR === '19' ? '19:00' : '18:00');

            // Fetch existing schedules for conflicts
            const conflicts = await query(
                `SELECT session_start_time, session_end_time, learner_id, instructor_id
                 FROM schedule WHERE session_date=$1`, [date]
            );

            const rows = conflicts.rows.map(r => ({
                start: toMin(r.session_start_time),
                end: toMin(r.session_end_time),
                learner_id: r.learner_id,
                instructor_id: r.instructor_id
            }));

            const step = (dur === 60) ? 60 : 30; // align 1h slots to the top of the hour
            for (let t = open; t + dur <= close; t += step) {
                const s = t; const e = t + dur;
                // check overlap for instructor or vehicle if provided
                const clash = rows.some(r => {
                    const overlap = Math.max(s, r.start) < Math.min(e, r.end);
                    if (!overlap) return false;
                    if (instructor_id && String(r.instructor_id) === String(instructor_id)) return true;
                    return false;
                });
                if (!clash) slots.push({ start_time: toHHMM(s), end_time: toHHMM(e) });
            }
        } else {
            return res.status(400).json({ success:false, message:'Invalid type' });
        }

        res.status(200).json({ success: true, data: slots });
    } catch (e) {
        console.error('Error generating slots:', e);
        res.status(500).json({ success:false, message:'Failed to generate slots', error: e.message });
    }
});

// GET monthly availability (must be before /:id route)
router.get('/monthly-availability', async (req, res) => {
    const { year, month } = req.query;

    // Validate required parameters
    if (!year || !month) {
        console.warn('Missing required parameters: year and month');
        return res.status(400).json({ message: 'Year and month parameters are required' });
    }

    // Validate year and month format
    const yearNum = parseInt(year, 10);
    const monthNum = parseInt(month, 10);

    if (isNaN(yearNum) || isNaN(monthNum) || monthNum < 1 || monthNum > 12) {
        console.warn('Invalid year or month:', { year, month });
        return res.status(400).json({ message: 'Invalid year or month format' });
    }

    try {
        console.log(`Fetching monthly availability for ${year}-${month}`);
        
        // Get the first and last day of the month (no UTC conversion)
        const startDate = new Date(yearNum, monthNum - 1, 1);
        const endDate = new Date(yearNum, monthNum, 0); // Last day of the month

        const fmt = (d) => {
            const y = d.getFullYear();
            const m = String(d.getMonth() + 1).padStart(2, '0');
            const day = String(d.getDate()).padStart(2, '0');
            return `${y}-${m}-${day}`;
        };

        // Query schedules for the month
        const result = await query(`
            SELECT 
                DATE(session_date) as date,
                session_start_time,
                session_end_time,
                COUNT(*) as booked_slots
            FROM schedule 
            WHERE session_date >= $1 AND session_date <= $2
            GROUP BY DATE(session_date), session_start_time, session_end_time
            ORDER BY DATE(session_date), session_start_time
        `, [fmt(startDate), fmt(endDate)]);

        // Process the results to create availability data
        const availability = {};
        
        result.rows.forEach(row => {
            const date = (row.date instanceof Date)
                ? `${row.date.getFullYear()}-${String(row.date.getMonth() + 1).padStart(2, '0')}-${String(row.date.getDate()).padStart(2, '0')}`
                : String(row.date).split('T')[0];
            if (!availability[date]) {
                availability[date] = {};
            }
            
            const timeSlot = `${row.session_start_time}-${row.session_end_time}`;
            availability[date][timeSlot] = {
                booked: row.booked_slots,
                available: Math.max(0, 3 - row.booked_slots) // Assuming max 3 slots per time slot
            };
        });

        console.log(`Found availability data for ${Object.keys(availability).length} days`);
        res.status(200).json({
            success: true,
            data: availability,
            month: monthNum,
            year: yearNum
        });
    } catch (error) {
        console.error('Error fetching monthly availability:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET schedule by ID
router.get('/:id', async (req, res) => {
    const { id: scheduleId } = req.params;

    if (isNaN(scheduleId)) {
        console.warn('Invalid Schedule ID:', scheduleId);
        return res.status(400).json({ message: 'Invalid Schedule ID. It must be a number.' });
    }

    try {
        console.log(`Fetching schedule with ID: ${scheduleId}`);
        const queryText = `
            SELECT s.*, l.full_name AS learner_name
            FROM schedule s
            JOIN learners l ON s.learner_id = l.learner_id
            WHERE s.schedule_id = $1
        `;

        const { rows } = await query(queryText, [scheduleId]);

        if (rows.length === 0) {
            console.warn('Schedule not found for ID:', scheduleId);
            return res.status(404).json({ message: 'Schedule not found' });
        }

        const schedule = rows[0];
        
        // Handle date formatting safely
        let formattedDate = '';
        try {
            if (schedule.session_date) {
                if (typeof schedule.session_date === 'string') {
                    // If it's already a string, use it directly
                    formattedDate = schedule.session_date.split('T')[0];
                } else {
                    // If it's a Date object, convert to ISO string
                    formattedDate = schedule.session_date.toISOString().split('T')[0];
                }
            }
        } catch (error) {
            console.warn('Error formatting date in getById:', schedule.session_date, error);
            formattedDate = '';
        }
        
        const formattedSchedule = {
            schedule_id: schedule.schedule_id,
            learner_id: schedule.learner_id,
            learner_name: schedule.learner_name,
            session_date: formattedDate,
            session_start_time: schedule.session_start_time, // Keep as string
            session_end_time: schedule.session_end_time // Keep as string
        };

        console.log('Fetched schedule:', formattedSchedule);
        res.status(200).json(formattedSchedule);
    } catch (error) {
        console.error('Error fetching schedule by ID:', error.message);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// POST create new schedule
router.post('/', async (req, res) => {
    const { 
        learner_id, 
        session_date, 
        session_start_time, 
        session_end_time,
        schedule_type = 'learner_license',
        instructor_id,
        lesson_type = 'Theory',
        status = 'Scheduled',
        max_capacity = 20,
        notes
    } = req.body;

    // Basic validation for required fields
    if (!learner_id || !session_date || !session_start_time || !session_end_time) {
        console.warn('Validation failed: All fields are required');
        return res.status(400).json({ message: 'All fields are required' });
    }

    // Validate schedule_type
    const validScheduleTypes = ['learner_license', 'driving_appointment'];
    if (!validScheduleTypes.includes(schedule_type)) {
        return res.status(400).json({ message: 'Invalid schedule_type. Must be learner_license or driving_appointment' });
    }

    // Validate lesson_type
    const validLessonTypes = ['Theory', 'Practical', 'Assessment', 'Written_Test'];
    if (!validLessonTypes.includes(lesson_type)) {
        return res.status(400).json({ message: 'Invalid lesson_type. Must be Theory, Practical, Assessment, or Written_Test' });
    }

    // Validate status
    const validStatuses = ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled', 'No_Show'];
    if (!validStatuses.includes(status)) {
        return res.status(400).json({ message: 'Invalid status. Must be Scheduled, Completed, Cancelled, Rescheduled, or No_Show' });
    }

    // For driving appointments, instructor is required
    if (schedule_type === 'driving_appointment' && !instructor_id) {
        return res.status(400).json({ message: 'Instructor is required for driving appointments' });
    }

    // Log the incoming request data for debugging
    console.log('Creating new schedule:', req.body);

    try {
        // Validate session_date as a string (in YYYY-MM-DD format)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(session_date)) {
            console.warn('Invalid date format:', session_date);
            return res.status(400).json({ message: 'Invalid date format. Use YYYY-MM-DD' });
        }

        // Validate session_start_time and session_end_time formats (HH:mm)
        const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

        if (!timeRegex.test(session_start_time) || !timeRegex.test(session_end_time)) {
            console.warn('Invalid time format:', { session_start_time, session_end_time });
            return res.status(400).json({ message: 'Invalid time format. Use HH:mm' });
        }

        // Prevent learner double-booking across any schedule type (overlap on same date)
        const overlapCheck = await query(`
            SELECT schedule_id, schedule_type, session_start_time, session_end_time
            FROM schedule
            WHERE learner_id = $1 AND session_date = $2
              AND (session_start_time < $4 AND session_end_time > $3)
        `, [learner_id, session_date, session_start_time, session_end_time]);

        if (overlapCheck.rows.length > 0) {
            return res.status(400).json({
                message: 'Learner has a conflicting booking at this time',
                conflict: overlapCheck.rows[0]
            });
        }

        // Check capacity for the time slot
        // For driving appointments, capacity is per-instructor (single booking)
        let capacityCheck;
        if (schedule_type === 'driving_appointment') {
            capacityCheck = await query(`
                SELECT COUNT(*) as current_count
                FROM schedule 
                WHERE session_date = $1 AND session_start_time = $2 AND session_end_time = $3
                  AND schedule_type = 'driving_appointment' AND instructor_id = $4
            `, [session_date, session_start_time, session_end_time, instructor_id]);
        } else {
            capacityCheck = await query(`
                SELECT COUNT(*) as current_count, COALESCE(MAX(max_capacity), 30) as max_cap
                FROM schedule 
                WHERE session_date = $1 AND session_start_time = $2 AND session_end_time = $3
                  AND schedule_type = 'learner_license'
            `, [session_date, session_start_time, session_end_time]);
        }
        
        const currentCount = parseInt(capacityCheck.rows[0].current_count);
        const maxCapacity = schedule_type === 'driving_appointment'
            ? 1
            : (parseInt(capacityCheck.rows[0].max_cap) || max_capacity || 30);
        
        if (currentCount >= maxCapacity) {
            return res.status(400).json({ 
                message: `Time slot is at maximum capacity (${maxCapacity}). Cannot add more bookings.` 
            });
        }

        // Prepare values
        const parsedMaxCapacity = Number.isFinite(Number(max_capacity)) 
            ? Number(max_capacity) 
            : (schedule_type === 'learner_license' ? 30 : 1);
        const normalizedInstructorId = (schedule_type === 'driving_appointment')
            ? instructor_id
            : (instructor_id === '' || instructor_id === undefined ? null : instructor_id);

        // Insert into the database
        const result = await query(
            `INSERT INTO schedule (
                learner_id, session_date, session_start_time, session_end_time,
                schedule_type, instructor_id, lesson_type, status, max_capacity, notes
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) RETURNING *`,
            [
                learner_id, session_date, session_start_time, session_end_time,
                schedule_type, normalizedInstructorId, lesson_type, status, parsedMaxCapacity, notes
            ]
        );

        const newSchedule = result.rows[0];
        const formattedSchedule = {
            ...newSchedule,
            session_date: newSchedule.session_date, // No conversion since it's already a string
            session_start_time: newSchedule.session_start_time, 
            session_end_time: newSchedule.session_end_time
        };

        console.log('Schedule created successfully:', formattedSchedule);
        res.status(201).json({
            message: 'Schedule created successfully',
            schedule: formattedSchedule
        });
    } catch (error) {
        console.error('Error creating schedule:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// PUT update schedule
router.put('/:id', async (req, res) => {
    const scheduleId = req.params.id;
    const { learner_id, session_date, session_start_time, session_end_time, instructor_id } = req.body;

    if (isNaN(scheduleId)) {
        console.warn('Invalid Schedule ID:', scheduleId);
        return res.status(400).json({ message: 'Schedule ID must be a number' });
    }

    if (!learner_id || !session_date || !session_start_time || !session_end_time) {
        console.warn('Validation failed: All fields are required');
        return res.status(400).json({ message: 'All fields are required' });
    }

    try {
        console.log(`Updating schedule with ID: ${scheduleId}`);

        // Fetch existing to know schedule_type for capacity logic
        const existing = await query('SELECT schedule_type, instructor_id FROM schedule WHERE schedule_id = $1', [scheduleId]);
        if (existing.rows.length === 0) {
            return res.status(404).json({ message: 'Schedule not found' });
        }
        const scheduleType = existing.rows[0].schedule_type;
        const newInstructorId = instructor_id ?? existing.rows[0].instructor_id;

        // Learner overlap check (same as POST)
        const overlapCheck = await query(`
            SELECT schedule_id FROM schedule
            WHERE learner_id = $1 AND session_date = $2 AND schedule_id <> $5
              AND (session_start_time < $4 AND session_end_time > $3)
        `, [learner_id, session_date, session_start_time, session_end_time, scheduleId]);
        if (overlapCheck.rows.length > 0) {
            return res.status(400).json({ message: 'Learner has a conflicting booking at this time' });
        }

        // Capacity/conflict check
        if (scheduleType === 'driving_appointment') {
            const cap = await query(`
                SELECT COUNT(*) as cnt FROM schedule
                WHERE session_date=$1 AND session_start_time=$2 AND session_end_time=$3
                  AND schedule_type='driving_appointment' AND instructor_id=$4 AND schedule_id <> $5
            `, [session_date, session_start_time, session_end_time, newInstructorId, scheduleId]);
            if (parseInt(cap.rows[0].cnt) > 0) {
                return res.status(400).json({ message: 'Instructor already has a booking at this time' });
            }
        } else {
            const cap = await query(`
                SELECT COUNT(*) as cnt, COALESCE(MAX(max_capacity),30) as max_cap FROM schedule
                WHERE session_date=$1 AND session_start_time=$2 AND session_end_time=$3
                  AND schedule_type='learner_license' AND schedule_id <> $4
            `, [session_date, session_start_time, session_end_time, scheduleId]);
            if (parseInt(cap.rows[0].cnt) >= parseInt(cap.rows[0].max_cap)) {
                return res.status(400).json({ message: 'Time slot is at maximum capacity' });
            }
        }

        const result = await query(
            'UPDATE schedule SET learner_id = $1, session_date = $2, session_start_time = $3, session_end_time = $4, instructor_id = COALESCE($6, instructor_id) WHERE schedule_id = $5 RETURNING *',
            [learner_id, session_date, session_start_time, session_end_time, scheduleId, instructor_id]
        );

        if (result.rows.length === 0) {
            console.warn('Schedule not found for update ID:', scheduleId);
            return res.status(404).json({ message: 'Schedule not found' });
        }

        const updatedSchedule = result.rows[0];
        
        // Handle date formatting safely
        let formattedDate = '';
        try {
            if (updatedSchedule.session_date) {
                if (typeof updatedSchedule.session_date === 'string') {
                    // If it's already a string, use it directly
                    formattedDate = updatedSchedule.session_date.split('T')[0];
                } else {
                    // If it's a Date object, convert to ISO string
                    formattedDate = updatedSchedule.session_date.toISOString().split('T')[0];
                }
            }
        } catch (error) {
            console.warn('Error formatting date in update:', updatedSchedule.session_date, error);
            formattedDate = '';
        }
        
        const formattedSchedule = {
            ...updatedSchedule,
            session_date: formattedDate,
            session_start_time: updatedSchedule.session_start_time, // Keep as string
            session_end_time: updatedSchedule.session_end_time // Keep as string
        };

        console.log('Schedule updated successfully:', formattedSchedule);
        res.status(200).json({
            message: 'Schedule updated successfully',
            schedule: formattedSchedule
        });
    } catch (error) {
        console.error('Error updating schedule:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// DELETE schedule
router.delete('/:id', async (req, res) => {
    const scheduleId = req.params.id;

    if (isNaN(scheduleId)) {
        console.warn('Invalid Schedule ID:', scheduleId);
        return res.status(400).json({ message: 'Schedule ID must be a number' });
    }

    try {
        console.log(`Deleting schedule with ID: ${scheduleId}`);
        const result = await query('DELETE FROM schedule WHERE schedule_id = $1 RETURNING *', [scheduleId]);

        if (result.rows.length === 0) {
            console.warn('Schedule not found for deletion ID:', scheduleId);
            return res.status(404).json({ message: 'Schedule not found' });
        }

        console.log('Schedule deleted successfully');
        res.status(200).json({ message: 'Schedule deleted successfully' });
    } catch (error) {
        console.error('Error deleting schedule:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET schedules by type (learner_license or driving_appointment)
router.get('/type/:schedule_type', async (req, res) => {
    try {
        const { schedule_type } = req.params;
        const { status, instructor_id } = req.query;
        
        console.log(`Fetching ${schedule_type} schedules...`);
        
        let whereClause = 'WHERE s.schedule_type = $1';
        let queryParams = [schedule_type];
        let paramIndex = 2;
        
        if (status) {
            whereClause += ` AND s.status = $${paramIndex}`;
            queryParams.push(status);
            paramIndex++;
        }
        
        if (instructor_id) {
            whereClause += ` AND s.instructor_id = $${paramIndex}`;
            queryParams.push(instructor_id);
            paramIndex++;
        }
        
        const result = await query(`
            SELECT s.schedule_id, s.learner_id, l.full_name as learner_name, 
                   s.session_date, s.session_start_time, s.session_end_time,
                   s.schedule_type, s.instructor_id, i.instructor_name,
                   s.lesson_type, s.status, s.max_capacity, s.current_bookings,
                   s.notes, s.created_at, s.updated_at
            FROM schedule s
            JOIN learners l ON s.learner_id = l.learner_id
            LEFT JOIN instructors i ON s.instructor_id = i.instructor_id
            ${whereClause}
            ORDER BY s.session_date, s.session_start_time
        `, queryParams);
        
        res.status(200).json({
            message: `${schedule_type} schedules fetched successfully`,
            data: result.rows,
            count: result.rows.length,
            schedule_type
        });
    } catch (error) {
        console.error('Error fetching schedules by type:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET capacity information for a specific time slot
router.get('/capacity/:date/:start_time/:end_time', async (req, res) => {
    try {
        const { date, start_time, end_time } = req.params;
        
        const result = await query(`
            SELECT 
                COUNT(*) as current_bookings,
                MAX(max_capacity) as max_capacity,
                schedule_type,
                array_agg(DISTINCT lesson_type) as lesson_types
            FROM schedule 
            WHERE session_date = $1 AND session_start_time = $2 AND session_end_time = $3
            GROUP BY schedule_type
        `, [date, start_time, end_time]);
        
        const capacityInfo = {
            date,
            start_time,
            end_time,
            slots: result.rows.map(row => ({
                schedule_type: row.schedule_type,
                current_bookings: parseInt(row.current_bookings),
                max_capacity: parseInt(row.max_capacity),
                available: parseInt(row.max_capacity) - parseInt(row.current_bookings),
                lesson_types: row.lesson_types
            }))
        };
        
        res.status(200).json({
            message: 'Capacity information fetched successfully',
            data: capacityInfo
        });
    } catch (error) {
        console.error('Error fetching capacity info:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET instructor availability for a specific date
router.get('/instructor-availability/:instructor_id/:date', async (req, res) => {
    try {
        const { instructor_id, date } = req.params;
        
        const result = await query(`
            SELECT 
                session_start_time,
                session_end_time,
                schedule_type,
                lesson_type,
                status,
                learner_id,
                l.full_name as learner_name
            FROM schedule s
            JOIN learners l ON s.learner_id = l.learner_id
            WHERE s.instructor_id = $1 AND s.session_date = $2
            ORDER BY session_start_time
        `, [instructor_id, date]);
        
        res.status(200).json({
            message: 'Instructor availability fetched successfully',
            data: {
                instructor_id,
                date,
                schedules: result.rows
            }
        });
    } catch (error) {
        console.error('Error fetching instructor availability:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// PATCH update schedule status
router.patch('/:id/status', async (req, res) => {
    try {
        const scheduleId = req.params.id;
        const { status, notes } = req.body;
        
        if (isNaN(scheduleId)) {
            return res.status(400).json({ message: 'Schedule ID must be a number' });
        }
        
        const validStatuses = ['Scheduled', 'Completed', 'Cancelled', 'Rescheduled', 'No_Show'];
        if (!validStatuses.includes(status)) {
            return res.status(400).json({ message: 'Invalid status. Must be Scheduled, Completed, Cancelled, Rescheduled, or No_Show' });
        }
        
        const result = await query(
            'UPDATE schedule SET status = $1, notes = COALESCE($2, notes), updated_at = CURRENT_TIMESTAMP WHERE schedule_id = $3 RETURNING *',
            [status, notes, scheduleId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Schedule not found' });
        }
        
        res.status(200).json({
            message: 'Schedule status updated successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error updating schedule status:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// GET schedule statistics
router.get('/stats/summary', async (req, res) => {
    try {
        const { schedule_type } = req.query;
        
        let whereClause = '';
        let queryParams = [];
        
        if (schedule_type) {
            whereClause = 'WHERE schedule_type = $1';
            queryParams = [schedule_type];
        }
        
        const result = await query(`
            SELECT 
                schedule_type,
                status,
                COUNT(*) as count,
                AVG(max_capacity) as avg_capacity,
                SUM(current_bookings) as total_bookings
            FROM schedule
            ${whereClause}
            GROUP BY schedule_type, status
            ORDER BY schedule_type, status
        `, queryParams);
        
        const stats = {};
        result.rows.forEach(row => {
            if (!stats[row.schedule_type]) {
                stats[row.schedule_type] = {};
            }
            stats[row.schedule_type][row.status] = {
                count: parseInt(row.count),
                avg_capacity: parseFloat(row.avg_capacity),
                total_bookings: parseInt(row.total_bookings)
            };
        });
        
        res.status(200).json({
            message: 'Schedule statistics fetched successfully',
            data: stats
        });
    } catch (error) {
        console.error('Error fetching schedule statistics:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

module.exports = router;
