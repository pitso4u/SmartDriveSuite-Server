const express = require('express');
const router = express.Router();
const db = require('../db');
const logger = require('../logger');
const { requireAdmin } = require('../middlewares/adminAuth');
const {
    formatDateOnly,
    formatTimeOnly,
    formatBookingDates,
    formatBookingRows,
    cleanId,
    cleanDate,
    cleanTime,
    cleanBoolean,
    cleanResult,
    cleanTestType,
    cleanNumber,
    VALID_TEST_TYPES,
    VALID_RESULTS
} = require('../utils/testBookingUtils');

// Columns returned for a test booking. Date/time columns are selected as plain
// strings so that they survive JSON serialisation without a timezone shift.
const BOOKING_COLUMNS = `
    tb.test_id,
    tb.enrollment_id,
    tb.learner_id,
    tb.test_type,
    to_char(tb.test_date, 'YYYY-MM-DD') AS test_date,
    to_char(tb.test_time, 'HH24:MI') AS test_time,
    tb.traffic_department,
    tb.vehicle_id,
    tb.instructor_id,
    tb.instructor_approved,
    to_char(tb.approval_date, 'YYYY-MM-DD') AS approval_date,
    tb.office_consultation_completed,
    tb.test_hire_required,
    tb.test_hire_cost,
    tb.attempt_number,
    tb.result,
    to_char(tb.result_date, 'YYYY-MM-DD') AS result_date,
    tb.notes,
    tb.created_at,
    l.full_name as learner_name,
    i.instructor_name,
    v.registration_number
`;

const BOOKING_FROM = `
    FROM test_bookings tb
    LEFT JOIN learners l ON tb.learner_id = l.learner_id
    LEFT JOIN instructors i ON tb.instructor_id = i.instructor_id
    LEFT JOIN vehicles v ON tb.vehicle_id = v.vehicle_id
`;

/**
 * The columns a write returns.
 *
 * The date-only columns are selected as plain strings with `to_char` rather
 * than letting the driver hand back a JavaScript Date. The driver parses a
 * `date` column as midnight *local* time, which means the calendar day then
 * depends on the server's timezone: the same row reads as a different day on
 * a machine in a different timezone, and in South Africa (UTC+2) it reads as
 * the previous day. Returning the string removes that dependency entirely.
 */
const BOOKING_WRITE_COLUMNS = `
    tb.test_id,
    tb.enrollment_id,
    tb.learner_id,
    tb.test_type,
    to_char(tb.test_date, 'YYYY-MM-DD') AS test_date,
    to_char(tb.test_time, 'HH24:MI') AS test_time,
    tb.traffic_department,
    tb.vehicle_id,
    tb.instructor_id,
    tb.instructor_approved,
    to_char(tb.approval_date, 'YYYY-MM-DD') AS approval_date,
    tb.office_consultation_completed,
    tb.test_hire_required,
    tb.test_hire_cost,
    tb.attempt_number,
    tb.result,
    to_char(tb.result_date, 'YYYY-MM-DD') AS result_date,
    tb.notes,
    tb.created_at,
    l.full_name as learner_name,
    i.instructor_name,
    v.registration_number
`;

/**
 * Look up the learner's active enrollment when the client did not supply one.
 * Only Active enrollments are considered, consistent with enrollmentsRoutes.js.
 */
const resolveEnrollmentId = async (enrollmentId, learnerId) => {
    if (enrollmentId) {
        return enrollmentId;
    }

    if (!learnerId) {
        return null;
    }

    const enrollmentResult = await db.query(
        `SELECT enrollment_id FROM enrollments
         WHERE learner_id = $1 AND status = 'Active'
         ORDER BY enrollment_date DESC LIMIT 1`,
        [learnerId]
    );

    return enrollmentResult.rows.length > 0 ? enrollmentResult.rows[0].enrollment_id : null;
};

// Every booking endpoint is admin-only: bookings carry learner, vehicle and
// instructor detail, and a booking can be created, edited or deleted.
router.use(requireAdmin);

// Get the options needed to build a booking form.
// This returns only the fields the form actually needs, so the admin app does
// not have to download full learner records (which include password hashes).
router.get('/options', async (req, res) => {
  try {
    const [learners, vehicles, instructors] = await Promise.all([
      db.query(`
        SELECT DISTINCT l.learner_id, l.full_name, l.id_number
        FROM learners l
        JOIN enrollments e ON e.learner_id = l.learner_id AND e.status = 'Active'
        ORDER BY l.full_name
      `),
      db.query(`
        SELECT vehicle_id, registration_number
        FROM vehicles
        ORDER BY registration_number
      `),
      db.query(`
        SELECT instructor_id, instructor_name
        FROM instructors
        ORDER BY instructor_name
      `)
    ]);

    res.json({
      success: true,
      data: {
        learners: learners.rows,
        vehicles: vehicles.rows,
        instructors: instructors.rows
      }
    });
  } catch (error) {
    logger.error('Error fetching test booking options:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test booking options',
      error: error.message
    });
  }
});

// Get all test bookings
router.get('/', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      ORDER BY tb.test_id DESC
    `);
    res.json({
      success: true,
      data: formatBookingRows(result.rows)
    });
  } catch (error) {
    logger.error('Error fetching test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test bookings',
      error: error.message
    });
  }
});

// Get test booking by ID
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      WHERE tb.test_id = $1
    `, [id]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }
    
    res.json({
      success: true,
      data: formatBookingDates(result.rows[0])
    });
  } catch (error) {
    logger.error('Error fetching test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test booking',
      error: error.message
    });
  }
});

// Get test bookings by learner
router.get('/learner/:learnerId', async (req, res) => {
  try {
    const { learnerId } = req.params;
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      WHERE tb.learner_id = $1
      ORDER BY tb.test_id DESC
    `, [learnerId]);
    
    res.json({
      success: true,
      data: formatBookingRows(result.rows)
    });
  } catch (error) {
    logger.error('Error fetching learner test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch learner test bookings',
      error: error.message
    });
  }
});

// Get test bookings by instructor
router.get('/instructor/:instructorId', async (req, res) => {
  try {
    const { instructorId } = req.params;
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      WHERE tb.instructor_id = $1
      ORDER BY tb.test_id DESC
    `, [instructorId]);
    
    res.json({
      success: true,
      data: formatBookingRows(result.rows)
    });
  } catch (error) {
    logger.error('Error fetching instructor test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch instructor test bookings',
      error: error.message
    });
  }
});

// Get pending test bookings
router.get('/pending', async (req, res) => {
  try {
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      WHERE tb.result = 'Pending'
      ORDER BY tb.test_id DESC
    `);
    res.json({
      success: true,
      data: formatBookingRows(result.rows)
    });
  } catch (error) {
    logger.error('Error fetching pending test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch pending test bookings',
      error: error.message
    });
  }
});

// Get upcoming test bookings
router.get('/upcoming/:days', async (req, res) => {
  try {
    const { days } = req.params;
    const result = await db.query(`
      SELECT ${BOOKING_COLUMNS}
      ${BOOKING_FROM}
      WHERE tb.test_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '${days} days'
      ORDER BY tb.test_date, tb.test_time
    `);
    res.json({
      success: true,
      data: formatBookingRows(result.rows)
    });
  } catch (error) {
    logger.error('Error fetching upcoming test bookings:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch upcoming test bookings',
      error: error.message
    });
  }
});

// Create new test booking
router.post('/', async (req, res) => {
  try {
    const {
      enrollment_id,
      learner_id,
      test_type,
      test_date,
      test_time,
      traffic_department,
      vehicle_id,
      instructor_id,
      instructor_approved,
      office_consultation_completed,
      test_hire_required,
      test_hire_cost,
      attempt_number,
      result,
      notes
    } = req.body;

    const finalLearnerId = cleanId(learner_id);
    const finalTestType = cleanTestType(test_type);
    const finalTestDate = cleanDate(test_date);
    const finalResult = cleanResult(result);

    if (!finalLearnerId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create test booking: a learner is required.'
      });
    }

    if (!finalTestType) {
      return res.status(400).json({
        success: false,
        message: `Cannot create test booking: test_type must be one of ${VALID_TEST_TYPES.join(', ')}.`
      });
    }

    if (!finalTestDate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create test booking: a valid test_date is required.'
      });
    }

    if (!finalResult) {
      return res.status(400).json({
        success: false,
        message: `Cannot create test booking: result must be one of ${VALID_RESULTS.join(', ')}.`
      });
    }

    // If enrollment_id is missing, fall back to the learner's active enrollment.
    const finalEnrollmentId = await resolveEnrollmentId(cleanId(enrollment_id), finalLearnerId);

    if (!finalEnrollmentId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot create test booking: Learner does not have an active enrollment.'
      });
    }

    const dbResult = await db.query(
      `INSERT INTO test_bookings (enrollment_id, learner_id, test_type, test_date, test_time, traffic_department, vehicle_id, instructor_id, instructor_approved, office_consultation_completed, test_hire_required, test_hire_cost, attempt_number, result, notes)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
       RETURNING test_id, enrollment_id, learner_id, test_type,
         to_char(test_date, 'YYYY-MM-DD') AS test_date,
         to_char(test_time, 'HH24:MI') AS test_time,
         traffic_department, vehicle_id, instructor_id, instructor_approved,
         to_char(approval_date, 'YYYY-MM-DD') AS approval_date,
         office_consultation_completed, test_hire_required, test_hire_cost,
         attempt_number, result,
         to_char(result_date, 'YYYY-MM-DD') AS result_date,
         notes, created_at`,
      [finalEnrollmentId, finalLearnerId, finalTestType, finalTestDate, cleanTime(test_time), traffic_department || null, cleanId(vehicle_id), cleanId(instructor_id), cleanBoolean(instructor_approved), cleanBoolean(office_consultation_completed), cleanBoolean(test_hire_required), cleanNumber(test_hire_cost), cleanNumber(attempt_number) || 1, finalResult, notes || null]
    );

    res.status(201).json({
      success: true,
      data: formatBookingDates(dbResult.rows[0]),
      message: 'Test booking created successfully'
    });
  } catch (error) {
    logger.error('Error creating test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create test booking',
      error: error.message
    });
  }
});

// Update test booking
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const {
      enrollment_id,
      learner_id,
      test_type,
      test_date,
      test_time,
      traffic_department,
      vehicle_id,
      instructor_id,
      instructor_approved,
      office_consultation_completed,
      test_hire_required,
      test_hire_cost,
      attempt_number,
      result,
      notes
    } = req.body;

    const existingResult = await db.query(
      `SELECT test_id, enrollment_id, learner_id, test_type,
         to_char(test_date, 'YYYY-MM-DD') AS test_date,
         to_char(test_time, 'HH24:MI') AS test_time,
         traffic_department, vehicle_id, instructor_id, instructor_approved,
         to_char(approval_date, 'YYYY-MM-DD') AS approval_date,
         office_consultation_completed, test_hire_required, test_hire_cost,
         attempt_number, result,
         to_char(result_date, 'YYYY-MM-DD') AS result_date,
         notes, created_at
       FROM test_bookings WHERE test_id = $1`,
      [id]
    );

    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    const existing = existingResult.rows[0];

    // A field that the client did not send keeps its current value. The booking
    // form does not include `result`, `notes` or the approval flags, so without
    // this an unrelated edit would wipe a recorded test result.
    const has = (key) => Object.prototype.hasOwnProperty.call(req.body, key);

    const finalLearnerId = has('learner_id') ? cleanId(learner_id) : existing.learner_id;
    const finalTestType = has('test_type') ? cleanTestType(test_type) : existing.test_type;
    const finalTestDate = has('test_date')
      ? cleanDate(test_date)
      : formatDateOnly(existing.test_date);

    if (!finalLearnerId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update test booking: a learner is required.'
      });
    }

    if (!finalTestType) {
      return res.status(400).json({
        success: false,
        message: `Cannot update test booking: test_type must be one of ${VALID_TEST_TYPES.join(', ')}.`
      });
    }

    if (!finalTestDate) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update test booking: a valid test_date is required.'
      });
    }

    let finalResult = existing.result;
    // An empty value means "not supplied" - the booking form does not carry the
    // result field, so the recorded outcome must be preserved.
    if (has('result') && result !== '' && result !== null && result !== undefined) {
      finalResult = cleanResult(result);
      if (!finalResult) {
        return res.status(400).json({
          success: false,
          message: `Cannot update test booking: result must be one of ${VALID_RESULTS.join(', ')}.`
        });
      }
    }

    // If enrollment_id is missing, fall back to the learner's active enrollment.
    const requestedEnrollmentId = has('enrollment_id') ? cleanId(enrollment_id) : existing.enrollment_id;
    const finalEnrollmentId = await resolveEnrollmentId(requestedEnrollmentId, finalLearnerId);

    if (!finalEnrollmentId) {
      return res.status(400).json({
        success: false,
        message: 'Cannot update test booking: Learner does not have an active enrollment.'
      });
    }

    const dbResult = await db.query(
      `UPDATE test_bookings
       SET enrollment_id = $1, learner_id = $2, test_type = $3, test_date = $4, test_time = $5,
           traffic_department = $6, vehicle_id = $7, instructor_id = $8, instructor_approved = $9,
           office_consultation_completed = $10, test_hire_required = $11, test_hire_cost = $12,
           attempt_number = $13, result = $14, notes = $15
       WHERE test_id = $16
       RETURNING test_id, enrollment_id, learner_id, test_type,
         to_char(test_date, 'YYYY-MM-DD') AS test_date,
         to_char(test_time, 'HH24:MI') AS test_time,
         traffic_department, vehicle_id, instructor_id, instructor_approved,
         to_char(approval_date, 'YYYY-MM-DD') AS approval_date,
         office_consultation_completed, test_hire_required, test_hire_cost,
         attempt_number, result,
         to_char(result_date, 'YYYY-MM-DD') AS result_date,
         notes, created_at`,
      [
        finalEnrollmentId,
        finalLearnerId,
        finalTestType,
        finalTestDate,
        has('test_time') ? cleanTime(test_time) : formatTimeOnly(existing.test_time),
        has('traffic_department') ? (traffic_department || null) : existing.traffic_department,
        has('vehicle_id') ? cleanId(vehicle_id) : existing.vehicle_id,
        has('instructor_id') ? cleanId(instructor_id) : existing.instructor_id,
        has('instructor_approved') ? cleanBoolean(instructor_approved) : existing.instructor_approved,
        has('office_consultation_completed') ? cleanBoolean(office_consultation_completed) : existing.office_consultation_completed,
        has('test_hire_required') ? cleanBoolean(test_hire_required) : existing.test_hire_required,
        has('test_hire_cost') ? cleanNumber(test_hire_cost) : existing.test_hire_cost,
        has('attempt_number') ? (cleanNumber(attempt_number) || existing.attempt_number) : existing.attempt_number,
        finalResult,
        has('notes') ? (notes || null) : existing.notes,
        id
      ]
    );

    if (dbResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: formatBookingDates(dbResult.rows[0]),
      message: 'Test booking updated successfully'
    });
  } catch (error) {
    logger.error('Error updating test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update test booking',
      error: error.message
    });
  }
});

// Delete test booking
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const result = await db.query('DELETE FROM test_bookings WHERE test_id = $1 RETURNING *', [id]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      message: 'Test booking deleted successfully'
    });
  } catch (error) {
    logger.error('Error deleting test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to delete test booking',
      error: error.message
    });
  }
});

// Approve test booking
router.patch('/:id/approve', async (req, res) => {
  try {
    const { id } = req.params;
    const { instructor_id } = req.body;

    const result = await db.query(
      `UPDATE test_bookings
       SET instructor_approved = true, instructor_id = $1, approval_date = CURRENT_DATE
       WHERE test_id = $2
       RETURNING test_id, enrollment_id, learner_id, test_type,
         to_char(test_date, 'YYYY-MM-DD') AS test_date,
         to_char(test_time, 'HH24:MI') AS test_time,
         traffic_department, vehicle_id, instructor_id, instructor_approved,
         to_char(approval_date, 'YYYY-MM-DD') AS approval_date,
         office_consultation_completed, test_hire_required, test_hire_cost,
         attempt_number, result,
         to_char(result_date, 'YYYY-MM-DD') AS result_date,
         notes, created_at`,
      [instructor_id, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: formatBookingDates(result.rows[0]),
      message: 'Test booking approved successfully'
    });
  } catch (error) {
    logger.error('Error approving test booking:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to approve test booking',
      error: error.message
    });
  }
});

// Update test result
router.patch('/:id/result', async (req, res) => {
  try {
    const { id } = req.params;
    const { result, notes } = req.body;

    // Validate before writing: an invalid value would otherwise fail the
    // database CHECK constraint and surface as a 500.
    const finalResult = cleanResult(result);
    if (!finalResult) {
      return res.status(400).json({
        success: false,
        message: `result must be one of ${VALID_RESULTS.join(', ')}.`
      });
    }

    const updateResult = await db.query(
      `UPDATE test_bookings
       SET result = $1, notes = $2, result_date = CURRENT_DATE
       WHERE test_id = $3
       RETURNING test_id, enrollment_id, learner_id, test_type,
         to_char(test_date, 'YYYY-MM-DD') AS test_date,
         to_char(test_time, 'HH24:MI') AS test_time,
         traffic_department, vehicle_id, instructor_id, instructor_approved,
         to_char(approval_date, 'YYYY-MM-DD') AS approval_date,
         office_consultation_completed, test_hire_required, test_hire_cost,
         attempt_number, result,
         to_char(result_date, 'YYYY-MM-DD') AS result_date,
         notes, created_at`,
      [finalResult, notes || null, id]
    );

    if (updateResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'Test booking not found'
      });
    }

    res.json({
      success: true,
      data: formatBookingDates(updateResult.rows[0]),
      message: 'Test result updated successfully'
    });
  } catch (error) {
    logger.error('Error updating test result:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to update test result',
      error: error.message
    });
  }
});

module.exports = router;
