const express = require('express');
const router = express.Router();
const { query } = require('../db'); // Import your database connection
const { requireAdmin } = require('../middlewares/adminAuth');

// Instructor records are staff data and the endpoints allow creating,
// updating and deleting instructors, so they are admin-only.
router.use(requireAdmin);

// Helper function to get valid specializations based on license hierarchy
const getValidSpecializations = (licenseCode) => {
    switch (licenseCode) {
        case 'Code 8':
            return ['Code 8'];
        case 'Code 10':
            return ['Code 8', 'Code 10'];
        case 'Code 14':
            return ['Code 8', 'Code 10', 'Code 14'];
        default:
            return [];
    }
};

// Get license hierarchy information (must be before /:id routes)
router.get('/license-hierarchy', (req, res) => {
    try {
        const hierarchy = {
            'Code 8': {
                label: 'Code 8 - Light Motor Vehicles',
                canTrain: ['Code 8'],
                description: 'Cars, motorcycles, and light commercial vehicles'
            },
            'Code 10': {
                label: 'Code 10 - Heavy Motor Vehicles',
                canTrain: ['Code 8', 'Code 10'],
                description: 'Buses, trucks, and heavy commercial vehicles'
            },
            'Code 14': {
                label: 'Code 14 - Extra Heavy Motor Vehicles',
                canTrain: ['Code 8', 'Code 10', 'Code 14'],
                description: 'Articulated vehicles, road trains, and extra heavy commercial vehicles'
            }
        };
        
        res.status(200).json({ 
            message: 'License hierarchy retrieved successfully', 
            data: hierarchy 
        });
    } catch (error) {
        console.error('Error fetching license hierarchy:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get instructors by vehicle code specialization (must be before /:id routes)
router.get('/by-vehicle-code/:vehicleCode', async (req, res) => {
    try {
        const { vehicleCode } = req.params;
        
        // Validate vehicle code
        if (!['Code 8', 'Code 10', 'Code 14'].includes(vehicleCode)) {
            return res.status(400).json({ message: 'Invalid vehicle code. Must be Code 8, Code 10, or Code 14' });
        }
        
        // Query instructors who can train the specified vehicle code
        const result = await query(
            'SELECT * FROM instructors WHERE $1 = ANY(specializations) AND (status IS NULL OR status = \'Active\') ORDER BY instructor_name',
            [vehicleCode]
        );
        
        res.status(200).json({ 
            message: 'Instructors retrieved successfully', 
            data: result.rows 
        });
    } catch (error) {
        console.error('Error fetching instructors by vehicle code:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Create a new instructor
router.post('/', async (req, res) => {
    try {
        const { 
            name, 
            instructor_name, 
            email, 
            contact_number, 
            specialization, 
            license_code,
            specializations,
            experience_years, 
            hire_date
        } = req.body;
        
        // Use name if provided, otherwise fallback to instructor_name
        const instructorName = name || instructor_name;
        
        // Validation
        if (!instructorName || !instructorName.trim()) {
            return res.status(400).json({ message: 'Instructor name is required' });
        }
        
        if (!email || !email.trim()) {
            return res.status(400).json({ message: 'Email is required' });
        }
        
        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address' });
        }
        
        // Validate license code if provided
        if (license_code && !['Code 8', 'Code 10', 'Code 14'].includes(license_code)) {
            return res.status(400).json({ message: 'Invalid license code. Must be Code 8, Code 10, or Code 14' });
        }

        // Validate specializations based on license hierarchy
        if (license_code && specializations) {
            const allowedSpecializations = getValidSpecializations(license_code);
            const invalidSpecializations = specializations.filter(spec => !allowedSpecializations.includes(spec));
            if (invalidSpecializations.length > 0) {
                return res.status(400).json({ 
                    message: `Invalid specializations for ${license_code}: ${invalidSpecializations.join(', ')}. Allowed: ${allowedSpecializations.join(', ')}` 
                });
            }
        }

        // Check for duplicate email
        const existingInstructor = await query('SELECT instructor_id FROM instructors WHERE email = $1', [email]);
        if (existingInstructor.rows.length > 0) {
            return res.status(400).json({ message: 'An instructor with this email already exists' });
        }
        
        const result = await query(
            'INSERT INTO instructors (instructor_name, email, contact_number, specialization, license_code, specializations, experience_years, hire_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
            [instructorName, email, contact_number, specialization, license_code, specializations, experience_years, hire_date]
        );
        
        res.status(201).json({ 
            message: 'Instructor created successfully', 
            data: result.rows[0] 
        });
    } catch (error) {
        console.error('Error creating instructor:', error);
        
        // Handle specific database errors
        if (error.code === '23505') { // Unique constraint violation
            return res.status(400).json({ message: 'An instructor with this email already exists' });
        }
        
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get all instructors
router.get('/', async (req, res) => {
    try {
        const result = await query('SELECT * FROM instructors ORDER BY instructor_id DESC');
        res.status(200).json({ 
            message: 'Instructors fetched successfully',
            data: result.rows,
            count: result.rows.length
        });
    } catch (error) {
        console.error('Error fetching instructors:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get a specific instructor by ID
router.get('/:id', async (req, res) => {
    try {
        const instructorId = req.params.id;
        const result = await query('SELECT * FROM instructors WHERE instructor_id = $1', [instructorId]);
        if (result.rows.length === 0) {
            res.status(404).json({ message: 'Instructor not found' });
        } else {
            res.status(200).json(result.rows[0]);
        }
    } catch (error) {
        console.error('Error fetching instructor:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update an instructor by ID
router.put('/:id', async (req, res) => {
    try {
        const instructorId = req.params.id;
        const {
            name, 
            instructor_name, 
            email, 
            contact_number, 
            specialization, 
            license_code,
            specializations,
            experience_years, 
            hire_date
        } = req.body;
        
        // Use name if provided, otherwise fallback to instructor_name
        const instructorName = name || instructor_name;
        
        // Validation
        if (!instructorName || !instructorName.trim()) {
            return res.status(400).json({ message: 'Instructor name is required' });
        }
        
        if (!email || !email.trim()) {
            return res.status(400).json({ message: 'Email is required' });
        }
        
        // Email validation
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            return res.status(400).json({ message: 'Please enter a valid email address' });
        }
        
        // Validate license code if provided
        if (license_code && !['Code 8', 'Code 10', 'Code 14'].includes(license_code)) {
            return res.status(400).json({ message: 'Invalid license code. Must be Code 8, Code 10, or Code 14' });
        }

        // Validate specializations based on license hierarchy
        if (license_code && specializations) {
            const allowedSpecializations = getValidSpecializations(license_code);
            const invalidSpecializations = specializations.filter(spec => !allowedSpecializations.includes(spec));
            if (invalidSpecializations.length > 0) {
                return res.status(400).json({ 
                    message: `Invalid specializations for ${license_code}: ${invalidSpecializations.join(', ')}. Allowed: ${allowedSpecializations.join(', ')}` 
                });
            }
        }

        // Check for duplicate email (excluding current instructor)
        const existingInstructor = await query(
            'SELECT instructor_id FROM instructors WHERE email = $1 AND instructor_id != $2', 
            [email, instructorId]
        );
        if (existingInstructor.rows.length > 0) {
            return res.status(400).json({ message: 'An instructor with this email already exists' });
        }
        
        const result = await query(
            'UPDATE instructors SET instructor_name = $1, email = $2, contact_number = $3, specialization = $4, license_code = $5, specializations = $6, experience_years = $7, hire_date = $8 WHERE instructor_id = $9 RETURNING *',
            [instructorName, email, contact_number, specialization, license_code, specializations, experience_years, hire_date, instructorId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Instructor not found' });
        }
        
        res.status(200).json({ 
            message: 'Instructor updated successfully', 
            data: result.rows[0] 
        });
    } catch (error) {
        console.error('Error updating instructor:', error);
        
        // Handle specific database errors
        if (error.code === '23505') { // Unique constraint violation
            return res.status(400).json({ message: 'An instructor with this email already exists' });
        }
        
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete an instructor by ID
router.delete('/:id', async (req, res) => {
    try {
        const instructorId = req.params.id;
        
        // Check if instructor exists before deleting
        const checkResult = await query('SELECT instructor_id FROM instructors WHERE instructor_id = $1', [instructorId]);
        if (checkResult.rows.length === 0) {
            return res.status(404).json({ message: 'Instructor not found' });
        }
        
        // Check if instructor has any related records (schedules, etc.)
        // This prevents orphaned records
        const relatedRecords = await query(
            'SELECT COUNT(*) as count FROM schedules WHERE instructor_id = $1', 
            [instructorId]
        );
        
        if (relatedRecords.rows[0].count > 0) {
            return res.status(400).json({ 
                message: 'Cannot delete instructor with existing schedules. Please reassign or delete schedules first.' 
            });
        }
        
        const result = await query('DELETE FROM instructors WHERE instructor_id = $1 RETURNING *', [instructorId]);
        
        res.status(200).json({ 
            message: 'Instructor deleted successfully',
            data: result.rows[0]
        });
    } catch (error) {
        console.error('Error deleting instructor:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get instructors by status - DISABLED: status column doesn't exist
// router.get('/status/:status', async (req, res) => {
//     try {
//         const status = req.params.status;
//         const result = await query(
//             'SELECT * FROM instructors WHERE status = $1 ORDER BY instructor_name', 
//             [status]
//         );
//         res.status(200).json({ 
//             message: `${status} instructors fetched successfully`,
//             data: result.rows,
//             count: result.rows.length
//         });
//     } catch (error) {
//         console.error('Error fetching instructors by status:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

// Search instructors
router.get('/search/:query', async (req, res) => {
    try {
        const searchQuery = req.params.query;
        const result = await query(
            `SELECT * FROM instructors 
             WHERE instructor_name ILIKE $1 
             OR email ILIKE $1 
             OR specialization ILIKE $1 
             ORDER BY instructor_name`,
            [`%${searchQuery}%`]
        );
        res.status(200).json({ 
            message: 'Search results fetched successfully',
            data: result.rows,
            count: result.rows.length,
            query: searchQuery
        });
    } catch (error) {
        console.error('Error searching instructors:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get instructor statistics
router.get('/stats/summary', async (req, res) => {
    try {
        const stats = await query(`
            SELECT 
                COUNT(*) as total
            FROM instructors
        `);
        
        // Since status column doesn't exist, set defaults for active/inactive/on_leave
        const result = stats.rows[0];
        result.active = result.total || 0;
        result.inactive = 0;
        result.on_leave = 0;
        result.avg_experience = 0;
        result.earliest_hire = null;
        result.latest_hire = null;
        
        res.status(200).json({ 
            message: 'Instructor statistics fetched successfully',
            data: result
        });
    } catch (error) {
        console.error('Error fetching instructor statistics:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Bulk update instructor status - DISABLED: status column doesn't exist
// router.patch('/bulk/status', async (req, res) => {
//     try {
//         const { instructor_ids, status } = req.body;
//         
//         if (!instructor_ids || !Array.isArray(instructor_ids) || instructor_ids.length === 0) {
//             return res.status(400).json({ message: 'Instructor IDs array is required' });
//         }
//         
//         if (!status) {
//             return res.status(400).json({ message: 'Status is required' });
//         }
//         
//         const validStatuses = ['Active', 'Inactive', 'On Leave'];
//         if (!validStatuses.includes(status)) {
//             return res.status(400).json({ message: 'Invalid status. Must be one of: Active, Inactive, On Leave' });
//         }
//         
//         const result = await query(
//             `UPDATE instructors 
//              SET status = $1 
//              WHERE instructor_id = ANY($2) 
//              RETURNING instructor_id, instructor_name, status`,
//             [status, instructor_ids]
//         );
//         
//         res.status(200).json({ 
//             message: `Updated ${result.rows.length} instructor(s) to ${status}`,
//             data: result.rows,
//             updated_count: result.rows.length
//         });
//     } catch (error) {
//         console.error('Error bulk updating instructor status:', error);
//         res.status(500).json({ message: 'Internal server error' });
//     }
// });

module.exports = router;
