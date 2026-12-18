const express = require('express');
const router = express.Router();
const db = require('../db'); // Adjust the path if necessary
const packageExpiry = require('../utils/packageExpiry');
const { requireAdmin } = require('../middlewares/adminAuth');
const { sanitiseLearner, sanitiseLearners } = require('../utils/sensitiveFields');

// Middleware to parse JSON request bodies
router.use(express.json());

// Middleware to parse URL-encoded request bodies
router.use(express.urlencoded({ extended: true }));

// Simplified authentication for internal private network use
// No rate limiting needed for secure private environment

// date_of_birth removed from the system – no derivation needed

// `/authenticate` stays open - it is how a learner signs in. Every other
// learner endpoint is admin-only: the records hold personal details, and they
// allow creating, updating and deleting learners.
router.post('/authenticate', async (req, res) => {
    const { username, password, deviceId } = req.body;
    console.log('Authentication attempt for username:', username);
    console.log('Password provided:', password ? 'YES' : 'NO');

    try {
        // Only the username is logged. The password is never written to the
        // log or echoed back, because this endpoint is reachable without
        // authentication.
        const queryText = 'SELECT * FROM learners WHERE username = $1 AND password = $2';

        const result = await db.query(queryText, [username, password]);
        console.log('Query result count:', result.rows.length);

        if (result.rows.length === 0) {
            console.log(`Authentication failed for username: ${username} - Invalid credentials`);

            // Check whether the user exists at all. Only the username is read:
            // this endpoint is unauthenticated, so it must never put a stored
            // password into the log.
            const userCheck = await db.query('SELECT username FROM learners WHERE username = $1', [username]);
            console.log('User exists in database:', userCheck.rows.length > 0 ? 'YES' : 'NO');

            return res.status(200).json({
                success: false,
                message: 'Invalid username or password',
                authenticated: false
            });
        }

        const learner = result.rows[0];
        console.log(`Authentication successful for username: ${username}`);
        console.log(`DeviceId received: ${deviceId || 'NOT PROVIDED'}`);
        
        // Track session if deviceId is provided
        if (deviceId) {
            try {
                // Check if session already exists
                const existingSession = await db.query(`
                    SELECT id FROM active_sessions 
                    WHERE username = $1 AND device_id = $2
                `, [username, deviceId]);
                
                // Determine device type from deviceId
                // For learner route, check deviceId - if it contains "admin", it's admin, otherwise client
                const deviceType = deviceId && deviceId.toLowerCase().includes('admin') ? 'admin' : 'client';
                
                if (existingSession.rows.length > 0) {
                    // Update existing session (including device_type in case it changed)
                    await db.query(`
                        UPDATE active_sessions
                        SET login_time = CURRENT_TIMESTAMP,
                            last_seen = CURRENT_TIMESTAMP,
                            is_online = true,
                            device_type = $3,
                            updated_at = CURRENT_TIMESTAMP
                        WHERE username = $1 AND device_id = $2
                    `, [username, deviceId, deviceType]);
                    console.log(`Session updated for learner ${username} on device ${deviceId} (type: ${deviceType})`);
                } else {
                    // Insert new session
                    await db.query(`
                        INSERT INTO active_sessions (username, device_id, device_type, login_time, last_seen, is_online)
                        VALUES ($1, $2, $3, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, true)
                    `, [username, deviceId, deviceType]);
                    console.log(`Session tracked for learner ${username} on device ${deviceId} (type: ${deviceType})`);
                }
            } catch (sessionError) {
                console.error('Error tracking learner session:', sessionError);
                console.error('Session error details:', sessionError.message, sessionError.stack);
                // Don't fail login if session tracking fails
            }
        } else {
            console.log(`No deviceId provided for learner ${username} - session not tracked`);
        }
        
        // Return consistent response format
        return res.status(200).json({
            success: true,
            message: 'Login successful',
            authenticated: true,
            data: {
                learner_id: learner.learner_id,
                username: learner.username,
                full_name: learner.full_name,
                email: learner.email,
                id_number: learner.id_number,
                package_type: learner.package_type,
                status: learner.status
            }
        });
    } catch (error) {
        console.error('Error during authentication:', error);
        return res.status(200).json({ 
            success: false,
            message: 'Login failed - Please check your credentials',
            authenticated: false,
            error: error.message 
        });
    }
});

async function insertOrUpdateLearner(learner) {
    try {
        // Check if the learner already exists
        const checkResult = await db.query(
            'SELECT * FROM learners WHERE email = $1', 
            [learner.email]
        );

        if (checkResult.rows.length > 0) {
            // Update the existing learner record
            await db.query(
                `UPDATE learners 
                 SET name = $1, username = $2, password = $3 
                 WHERE email = $4`,
                [learner.name, learner.username, learner.password, learner.email]
            );
            return { message: 'Learner updated successfully' };
        } else {
            // Insert a new learner record
            await db.query(
                `INSERT INTO learners (name, username, password, email) 
                 VALUES ($1, $2, $3, $4)`,
                [learner.name, learner.username, learner.password, learner.email]
            );
            return { message: 'Learner inserted successfully' };
        }
    } catch (error) {
        console.error('Error in insertOrUpdateLearner:', error);
        throw new Error('Database operation failed');
    }
}

module.exports = {
    insertOrUpdateLearner
};

// From here on every route requires an administrator session.
router.use(requireAdmin);

router.post('/', async (req, res) => {
    const {
        username, password, full_name, email, address, contact_number,
        id_number, package_type, status, registration_date
    } = req.body;

    // Validate required fields
    if (!username || !password || !full_name || !email) {
        return res.status(400).json({
            success: false,
            errorMessage: 'Username, password, full name, and email are required',
            data: null
        });
    }

    try {
        // Set registration_date to current time if not provided
        const regDate = registration_date || new Date().toISOString();

        const result = await db.query(
            `INSERT INTO learners (
                username, password, full_name, email, address, 
                contact_number, id_number, package_type, status, registration_date
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
            RETURNING *`,
            [
                username, password, full_name, email,
                address || null, contact_number || null,
                id_number || null, package_type || null, 
                status || 'Active', regDate
            ]
        );

        // Calculate expiry info for the new learner
        const learner = result.rows[0];
        const expiryInfo = packageExpiry.getPackageExpiryInfo(learner);

        res.status(201).json({
            success: true,
            errorMessage: null,
            data: {
                ...learner,
                expiry_info: expiryInfo
            }
        });
    } catch (error) {
        console.error('Error during learner creation:', error);
        res.status(500).json({
            success: false,
            errorMessage: 'Internal server error',
            data: null
        });
    }
});

router.post('/insertOrUpdateLearner', async (req, res) => {
    const learner = req.body;
    
    try {
        const result = await learnerRepository.insertOrUpdateLearner(learner);
        res.status(200).json(result);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
});

// Get learner count
router.get('/count', async (req, res) => {
    try {
        const result = await db.query('SELECT COUNT(*) as count FROM learners');
        res.json({ count: parseInt(result.rows[0].count) });
    } catch (error) {
        console.error('Error getting learner count:', error);
        res.status(500).json({ 
            success: false, 
            message: 'Error getting learner count',
            error: error.message 
        });
    }
});

// Fetch summary
router.get('/summary', async (req, res) => {
    const learnerId = parseInt(req.query.learnerId, 10);

    if (isNaN(learnerId)) {
        return res.status(400).json({ message: 'Invalid Learner ID' });
    }

    try {
        // Get total learners
        const totalLearnersResult = await db.query(
            'SELECT COUNT(*) AS totalLearners FROM learners'
        );
        const totalLearners = totalLearnersResult.rows[0].totalLearners;

        res.json({
            totalLearners
        });
    } catch (error) {
        console.error('Error fetching summary:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Fetch all learners with filtering
router.get('/', async (req, res) => {
    try {
        const { 
            status, 
            search 
        } = req.query;
        
        let whereClause = '';
        let queryParams = [];
        let paramIndex = 1;
        
        // Build dynamic WHERE clause based on query parameters
        const conditions = [];
        
        if (status) {
            conditions.push(`status = $${paramIndex}`);
            queryParams.push(status);
            paramIndex++;
        }
        
        if (search) {
            conditions.push(`(
                full_name ILIKE $${paramIndex} OR 
                email ILIKE $${paramIndex} OR 
                username ILIKE $${paramIndex} OR
                id_number ILIKE $${paramIndex}
            )`);
            queryParams.push(`%${search}%`);
            paramIndex++;
        }
        
        if (conditions.length > 0) {
            whereClause = 'WHERE ' + conditions.join(' AND ');
        }
        
        const result = await db.query(`
            SELECT *
            FROM learners
            ${whereClause}
            ORDER BY full_name
        `, queryParams);

        // The learner's password and profile photo never leave the server.
        result.rows = sanitiseLearners(result.rows);

        // Process learners to add expiry info and update expired ones
        const processedLearners = [];
        const expiredLearnerIds = [];

        for (const learner of result.rows) {
            try {
                const expiryInfo = packageExpiry.getPackageExpiryInfo(learner);
                const updatedStatus = packageExpiry.getUpdatedLearnerStatus(learner);
                
                // Check if learner should be marked as expired
                if (updatedStatus === 'Expired' && learner.status === 'Active') {
                    expiredLearnerIds.push(learner.learner_id);
                }

                processedLearners.push({
                    ...learner,
                    expiry_info: expiryInfo,
                    updated_status: updatedStatus
                });
            } catch (error) {
                console.error(`Error processing learner ${learner.learner_id}:`, error.message);
                // Add learner without expiry info if there's an error
                processedLearners.push({
                    ...learner,
                    expiry_info: {
                        hasValidPackage: false,
                        expiryDate: null,
                        daysRemaining: 0,
                        isExpired: false,
                        status: 'Error Processing'
                    },
                    updated_status: learner.status
                });
            }
        }

        // Update expired learners in batch
        if (expiredLearnerIds.length > 0) {
            console.log(`Updating ${expiredLearnerIds.length} expired learners to Inactive status`);
            await db.query(
                        `UPDATE learners SET status = 'Expired', updated_at = CURRENT_TIMESTAMP 
                         WHERE learner_id = ANY($1)`,
                [expiredLearnerIds]
            );
            
            // Update the processed learners with the new status
            processedLearners.forEach(learner => {
                if (expiredLearnerIds.includes(learner.learner_id)) {
                    learner.status = 'Inactive';
                }
            });
        }
        
        res.status(200).json({
            message: 'Learners fetched successfully',
            data: processedLearners,
            count: processedLearners.length,
            filters: {
                status,
                search
            },
            expired_updated: expiredLearnerIds.length
        });
    } catch (error) {
        console.error('Error fetching learners:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get learner by username
router.get('/username/:username', async (req, res) => {
    const username = req.params.username;

    try {
        const queryText = 'SELECT * FROM learners WHERE username = $1';
        console.log('Executing query:', queryText, [username]);

        const result = await db.query(queryText, [username]);

        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Learner not found' });
        }

        res.status(200).json(sanitiseLearner(result.rows[0]));
    } catch (error) {
        console.error('Error fetching learner by username:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Get learner by ID
router.get('/:id', async (req, res) => {
    const learnerId = req.params.id;
    if (isNaN(learnerId)) {
        return res.status(400).json({ message: 'Learner ID must be a number' });
    }

    try {
        const result = await db.query('SELECT * FROM learners WHERE learner_id = $1', [learnerId]);
        if (result.rows.length === 0) {
            return res.status(404).json({ message: 'Learner not found' });
        }
        res.status(200).json(sanitiseLearner(result.rows[0]));
    } catch (error) {
        console.error('Error fetching learner by ID:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Update learner by ID
router.put('/:id', async (req, res) => {
    const learnerId = req.params.id;
    const {
        username,
        password,
        full_name,
        email,
        address,
        contact_number,
        id_number,
        package_type,
        status
    } = req.body;

    // Validate required fields
    if (!username || !password || !full_name || !email) {
        return res.status(400).json({ message: 'Username, password, full name, and email are required' });
    }

    if (isNaN(learnerId)) {
        return res.status(400).json({ message: 'Learner ID must be a number' });
    }

    try {
        // Update the learner in the database
        const result = await db.query(
            `UPDATE learners
             SET username = $1, password = $2, full_name = $3, email = $4, address = $5, 
                 contact_number = $6, id_number = $7, 
                 package_type = $8, status = $9, updated_at = CURRENT_TIMESTAMP
             WHERE learner_id = $10`,
            [
                username,
                password,
                full_name,
                email,
                address || null,
                contact_number || null,
                id_number || null,
                package_type || null,
                status || 'Active',
                learnerId
            ]
        );

        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Learner not found' });
        }

        res.status(200).json({ message: 'Learner updated successfully' });
    } catch (error) {
        console.error('Error updating learner:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});

// Delete learner by ID
router.delete('/:id', async (req, res) => {
    const learnerId = req.params.id;

    if (isNaN(learnerId)) {
        return res.status(400).json({ message: 'Learner ID must be a number' });
    }

    try {
        const result = await db.query('DELETE FROM learners WHERE learner_id = $1', [learnerId]);

        if (result.rowCount === 0) {
            return res.status(404).json({ message: 'Learner not found' });
        }

        res.status(204).send(); // No content to return
    } catch (error) {
        console.error('Error deleting learner:', error);
        res.status(500).json({ message: 'Internal server error' });
    }
});


// GET learner statistics
router.get('/stats/summary', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT 
                status,
                package_type,
                COUNT(*) as count
            FROM learners
            GROUP BY status, package_type
            ORDER BY status, package_type
        `);
        
        const stats = {
            total: 0,
            by_status: {},
            by_package_type: {}
        };
        
        result.rows.forEach(row => {
            stats.total += parseInt(row.count);
            stats.by_status[row.status] = (stats.by_status[row.status] || 0) + parseInt(row.count);
            stats.by_package_type[row.package_type] = (stats.by_package_type[row.package_type] || 0) + parseInt(row.count);
        });
        
        res.status(200).json({
            message: 'Learner statistics fetched successfully',
            data: stats
        });
    } catch (error) {
        console.error('Error fetching learner statistics:', error);
        res.status(500).json({ message: 'Internal server error', error: error.message });
    }
});

// Route to manually check and update expired learners
router.post('/check-expiry', async (req, res) => {
    try {
        console.log('Checking for expired learners...');
        
        // Get all active learners with package information
        const result = await db.query(`
            SELECT * FROM learners 
            WHERE status = 'Active' 
            AND package_type IS NOT NULL 
            AND registration_date IS NOT NULL
        `);

        const expiredLearnerIds = [];
        
        for (const learner of result.rows) {
            const isExpired = packageExpiry.isPackageExpired(
                learner.registration_date, 
                learner.package_type
            );
            
            if (isExpired) {
                expiredLearnerIds.push(learner.learner_id);
                console.log(`Learner ${learner.full_name} (ID: ${learner.learner_id}) package expired`);
            }
        }

        // Update expired learners
        if (expiredLearnerIds.length > 0) {
            await db.query(
                        `UPDATE learners SET status = 'Expired', updated_at = CURRENT_TIMESTAMP 
                         WHERE learner_id = ANY($1)`,
                [expiredLearnerIds]
            );
            
            console.log(`Updated ${expiredLearnerIds.length} learners to Inactive status`);
        }

        res.status(200).json({
            success: true,
            message: `Checked ${result.rows.length} active learners`,
            expired_count: expiredLearnerIds.length,
            expired_learner_ids: expiredLearnerIds
        });
    } catch (error) {
        console.error('Error checking learner expiry:', error);
        res.status(500).json({
            success: false,
            message: 'Error checking learner expiry',
            error: error.message
        });
    }
});

// Route to get expiry information for a specific learner
router.get('/:id/expiry-info', async (req, res) => {
    const learnerId = req.params.id;
    
    if (isNaN(learnerId)) {
        return res.status(400).json({ 
            success: false,
            message: 'Learner ID must be a number' 
        });
    }

    try {
        const result = await db.query(
            'SELECT * FROM learners WHERE learner_id = $1', 
            [learnerId]
        );
        
        if (result.rows.length === 0) {
            return res.status(404).json({ 
                success: false,
                message: 'Learner not found' 
            });
        }

        const learner = result.rows[0];
        const expiryInfo = packageExpiry.getPackageExpiryInfo(learner);
        const updatedStatus = packageExpiry.getUpdatedLearnerStatus(learner);

        res.status(200).json({
            success: true,
            data: {
                learner: sanitiseLearner(learner),
                expiry_info: expiryInfo,
                updated_status: updatedStatus
            }
        });
    } catch (error) {
        console.error('Error getting learner expiry info:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

// Route to fetch a single learner's login credentials.
//
// The learner password is stripped from every general learner response, so
// that a list of 175 learners does not push 175 plaintext passwords to every
// browser on the network. The QR-code login flow still needs the credentials
// for the one learner an administrator has explicitly asked for, so they are
// fetched on demand, one learner at a time, behind admin authentication.
router.get('/:id/credentials', async (req, res) => {
    const learnerId = req.params.id;

    if (isNaN(learnerId)) {
        return res.status(400).json({
            success: false,
            message: 'Learner ID must be a number'
        });
    }

    try {
        const result = await db.query(
            'SELECT learner_id, username, password, full_name FROM learners WHERE learner_id = $1',
            [learnerId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Learner not found'
            });
        }

        const learner = result.rows[0];

        res.status(200).json({
            success: true,
            data: {
                learner_id: learner.learner_id,
                username: learner.username,
                password: learner.password,
                full_name: learner.full_name
            }
        });
    } catch (error) {
        console.error('Error fetching learner credentials:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        });
    }
});

module.exports = router;
