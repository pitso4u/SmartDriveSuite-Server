/**
 * Audit Logging Utility
 * Tracks all critical actions in the system
 */

const { query } = require('../db');
const logger = require('../logger');

/**
 * Create an audit log entry
 * @param {Object} data - Audit log data
 * @param {number} data.user_id - User ID performing the action
 * @param {string} data.user_type - Type of user (learner, instructor, admin)
 * @param {string} data.action - Action performed
 * @param {string} data.object_type - Type of object affected
 * @param {string} data.object_id - ID of object affected
 * @param {Object} data.meta - Additional metadata
 * @param {string} data.ip_address - IP address of the request
 * @param {string} data.user_agent - User agent string
 */
async function createAuditLog(data) {
    try {
        const {
            user_id,
            user_type,
            action,
            object_type,
            object_id,
            meta = {},
            ip_address,
            user_agent
        } = data;

        const result = await query(
            `INSERT INTO audit_logs 
            (user_id, user_type, action, object_type, object_id, meta, ip_address, user_agent, timestamp)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, CURRENT_TIMESTAMP)
            RETURNING *`,
            [user_id, user_type, action, object_type, object_id, JSON.stringify(meta), ip_address, user_agent]
        );

        logger.info(`Audit log created: ${action} by ${user_type} ${user_id}`);
        return result.rows[0];
    } catch (error) {
        logger.error('Error creating audit log:', error);
        // Don't throw error - audit logging should not break the main flow
        return null;
    }
}

/**
 * Middleware to automatically log actions
 */
function auditMiddleware(action, objectType) {
    return async (req, res, next) => {
        // Store original json function
        const originalJson = res.json.bind(res);

        // Override json function
        res.json = function(data) {
            // Only log successful operations (2xx status codes)
            if (res.statusCode >= 200 && res.statusCode < 300) {
                const auditData = {
                    user_id: req.user?.id,
                    user_type: req.user?.role,
                    action: action,
                    object_type: objectType,
                    object_id: data?.data?.id || req.params.id,
                    meta: {
                        method: req.method,
                        path: req.path,
                        body: req.body,
                        query: req.query
                    },
                    ip_address: req.ip || req.connection.remoteAddress,
                    user_agent: req.headers['user-agent']
                };

                // Don't await - log asynchronously
                createAuditLog(auditData).catch(err => 
                    logger.error('Audit logging failed:', err)
                );
            }

            // Call original json function
            return originalJson(data);
        };

        next();
    };
}

/**
 * Get audit logs with filtering
 */
async function getAuditLogs(filters = {}) {
    try {
        const {
            user_id,
            user_type,
            action,
            object_type,
            from_date,
            to_date,
            limit = 100,
            offset = 0
        } = filters;

        let whereClause = [];
        let params = [];
        let paramCount = 1;

        if (user_id) {
            whereClause.push(`user_id = $${paramCount++}`);
            params.push(user_id);
        }

        if (user_type) {
            whereClause.push(`user_type = $${paramCount++}`);
            params.push(user_type);
        }

        if (action) {
            whereClause.push(`action = $${paramCount++}`);
            params.push(action);
        }

        if (object_type) {
            whereClause.push(`object_type = $${paramCount++}`);
            params.push(object_type);
        }

        if (from_date) {
            whereClause.push(`timestamp >= $${paramCount++}`);
            params.push(from_date);
        }

        if (to_date) {
            whereClause.push(`timestamp <= $${paramCount++}`);
            params.push(to_date);
        }

        const whereString = whereClause.length > 0 ? `WHERE ${whereClause.join(' AND ')}` : '';

        params.push(limit, offset);

        const result = await query(
            `SELECT * FROM audit_logs 
            ${whereString}
            ORDER BY timestamp DESC
            LIMIT $${paramCount++} OFFSET $${paramCount++}`,
            params
        );

        return result.rows;
    } catch (error) {
        logger.error('Error fetching audit logs:', error);
        throw error;
    }
}

module.exports = {
    createAuditLog,
    auditMiddleware,
    getAuditLogs
};

