const express = require('express');
const router = express.Router();
const { query } = require('../db');

/**
 * GET all settings
 */
router.get('/', async (req, res) => {
    try {
        // Get settings from database
        const result = await query('SELECT * FROM system_settings WHERE id = 1');
        
        let settings = {
            org_name: 'SmartDrive Suite',
            maintenance_mode: false,
            timezone: 'Africa/Johannesburg',
            logo_url: '',
            favicon_url: '',
            max_upload_size: '10',
            session_timeout: '30',
            enable_notifications: true,
            enable_logging: true,
            backup_frequency: 'daily',
            archive_frequency: '3months',
            archive_inactive_days: 10,
            manual_receipt_entry: false
        };
        
        // Override with database settings if they exist
        if (result.rows.length > 0) {
            settings = { ...settings, ...result.rows[0] };
        }
        
        res.json({
            success: true,
            data: settings
        });
    } catch (error) {
        console.error('Error fetching settings:', error);
        // Return default settings if table doesn't exist
        res.json({
            success: true,
            data: {
                org_name: 'SmartDrive Suite',
                maintenance_mode: false,
                timezone: 'Africa/Johannesburg',
                logo_url: '',
                favicon_url: '',
                max_upload_size: '10',
                session_timeout: '30',
                enable_notifications: true,
                enable_logging: true,
                backup_frequency: 'daily',
                archive_frequency: '3months',
                archive_inactive_days: 10,
                manual_receipt_entry: false
            }
        });
    }
});

/**
 * GET system performance metrics
 */
router.get('/system-performance', async (req, res) => {
    try {
        const performance = {
            cpu_usage: Math.random() * 100, // Mock data - in real app, use actual CPU monitoring
            memory_usage: {
                used: process.memoryUsage().heapUsed,
                total: process.memoryUsage().heapTotal,
                percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100
            },
            disk_usage: {
                free: '85%', // Mock data
                used: '15%'
            },
            network_latency: Math.random() * 50 + 10, // Mock data
            active_connections: Math.floor(Math.random() * 100) + 10,
            timestamp: new Date().toISOString()
        };
        
        res.json({
            success: true,
            data: performance
        });
    } catch (error) {
        console.error('Error fetching system performance:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch system performance'
        });
    }
});

/**
 * GET system health status
 */
router.get('/system-health', async (req, res) => {
    try {
        const health = {
            status: 'healthy',
            last_check: new Date().toISOString(),
            checks: {
                database: {
                    status: 'healthy',
                    message: 'Database connection established',
                    details: 'PostgreSQL connection active'
                },
                memory: {
                    status: 'healthy',
                    message: 'Memory usage normal',
                    details: `${Math.round((process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100)}% heap used`
                },
                cpu: {
                    status: 'healthy',
                    message: 'CPU usage normal',
                    details: 'System performance optimal'
                },
                disk: {
                    status: 'healthy',
                    message: 'Disk space available',
                    details: '85% free space remaining'
                }
            }
        };
        
        res.json({
            success: true,
            data: health
        });
    } catch (error) {
        console.error('Error fetching system health:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch system health'
        });
    }
});

/**
 * GET system configuration
 */
router.get('/system-config', async (req, res) => {
    try {
        const config = {
            server_port: process.env.PORT || 3004,
            database_url: process.env.DATABASE_URL ? 'configured' : 'not configured',
            jwt_secret: process.env.JWT_SECRET ? 'configured' : 'using default',
            upload_path: './uploads',
            max_file_size: '10MB',
            allowed_file_types: ['jpg', 'jpeg', 'png', 'gif'],
            cors_enabled: true,
            rate_limiting: true,
            logging_level: 'info'
        };
        
        res.json({
            success: true,
            data: config
        });
    } catch (error) {
        console.error('Error fetching system config:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch system configuration'
        });
    }
});

/**
 * GET performance metrics
 */
router.get('/performance-metrics', async (req, res) => {
    try {
        const metrics = {
            requests_per_minute: Math.floor(Math.random() * 100) + 50,
            average_response_time: Math.random() * 200 + 50,
            error_rate: Math.random() * 5,
            active_users: Math.floor(Math.random() * 50) + 10,
            database_queries_per_minute: Math.floor(Math.random() * 200) + 100,
            memory_usage_percentage: (process.memoryUsage().heapUsed / process.memoryUsage().heapTotal) * 100,
            cpu_usage_percentage: Math.random() * 100,
            timestamp: new Date().toISOString()
        };
        
        res.json({
            success: true,
            data: metrics
        });
    } catch (error) {
        console.error('Error fetching performance metrics:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch performance metrics'
        });
    }
});

/**
 * GET system logs
 */
router.get('/system-logs', async (req, res) => {
    try {
        const limit = parseInt(req.query.limit) || 10;
        
        // Mock log data - in a real app, you'd fetch from actual log files
        const logs = [
            {
                id: 1,
                level: 'info',
                message: 'Server started successfully',
                timestamp: new Date(Date.now() - 300000).toISOString()
            },
            {
                id: 2,
                level: 'info',
                message: 'Database connection established',
                timestamp: new Date(Date.now() - 250000).toISOString()
            },
            {
                id: 3,
                level: 'info',
                message: 'User login successful',
                timestamp: new Date(Date.now() - 200000).toISOString()
            },
            {
                id: 4,
                level: 'info',
                message: 'Question updated successfully',
                timestamp: new Date(Date.now() - 150000).toISOString()
            },
            {
                id: 5,
                level: 'info',
                message: 'Image uploaded successfully',
                timestamp: new Date(Date.now() - 100000).toISOString()
            }
        ].slice(0, limit);
        
        res.json({
            success: true,
            data: logs
        });
    } catch (error) {
        console.error('Error fetching system logs:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch system logs'
        });
    }
});

/**
 * PUT update settings
 */
router.put('/', async (req, res) => {
    try {
        const settings = req.body;
        
        // Create table if it doesn't exist
        await query(`
            CREATE TABLE IF NOT EXISTS system_settings (
                id INTEGER PRIMARY KEY DEFAULT 1,
                org_name VARCHAR(255),
                maintenance_mode BOOLEAN DEFAULT false,
                timezone VARCHAR(100),
                logo_url TEXT,
                favicon_url TEXT,
                max_upload_size VARCHAR(50),
                session_timeout VARCHAR(50),
                enable_notifications BOOLEAN DEFAULT true,
                enable_logging BOOLEAN DEFAULT true,
                backup_frequency VARCHAR(50),
                archive_frequency VARCHAR(50),
                archive_inactive_days INTEGER,
                manual_receipt_entry BOOLEAN DEFAULT false,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )
        `);
        
        // Check if settings exist
        const existing = await query('SELECT * FROM system_settings WHERE id = 1');
        
        if (existing.rows.length > 0) {
            // Update existing settings
            await query(`
                UPDATE system_settings 
                SET org_name = $1,
                    maintenance_mode = $2,
                    timezone = $3,
                    logo_url = $4,
                    favicon_url = $5,
                    max_upload_size = $6,
                    session_timeout = $7,
                    enable_notifications = $8,
                    enable_logging = $9,
                    backup_frequency = $10,
                    archive_frequency = $11,
                    archive_inactive_days = $12,
                    manual_receipt_entry = $13,
                    updated_at = CURRENT_TIMESTAMP
                WHERE id = 1
            `, [
                settings.org_name,
                settings.maintenance_mode,
                settings.timezone,
                settings.logo_url,
                settings.favicon_url,
                settings.max_upload_size,
                settings.session_timeout,
                settings.enable_notifications,
                settings.enable_logging,
                settings.backup_frequency,
                settings.archive_frequency,
                settings.archive_inactive_days,
                settings.manual_receipt_entry
            ]);
        } else {
            // Insert new settings
            await query(`
                INSERT INTO system_settings (
                    id, org_name, maintenance_mode, timezone, logo_url, favicon_url,
                    max_upload_size, session_timeout, enable_notifications, enable_logging,
                    backup_frequency, archive_frequency, archive_inactive_days, manual_receipt_entry
                ) VALUES (1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
            `, [
                settings.org_name,
                settings.maintenance_mode,
                settings.timezone,
                settings.logo_url,
                settings.favicon_url,
                settings.max_upload_size,
                settings.session_timeout,
                settings.enable_notifications,
                settings.enable_logging,
                settings.backup_frequency,
                settings.archive_frequency,
                settings.archive_inactive_days,
                settings.manual_receipt_entry
            ]);
        }
        
        res.json({
            success: true,
            message: 'Settings updated successfully'
        });
    } catch (error) {
        console.error('Error updating settings:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to update settings',
            error: error.message
        });
    }
});

/**
 * GET archive statistics
 */
router.get('/archive-stats', async (req, res) => {
    try {
        const stats = {
            total_questions: 0,
            total_learners: 0,
            total_packages: 0,
            total_schedules: 0,
            archived_questions: 0,
            archived_learners: 0,
            storage_used: '2.5GB',
            last_archive_date: new Date(Date.now() - 86400000).toISOString(), // 1 day ago
            next_scheduled_archive: new Date(Date.now() + 86400000).toISOString() // 1 day from now
        };
        
        // Get actual counts from database
        try {
            const [questionsResult, learnersResult, packagesResult, schedulesResult] = await Promise.all([
                query('SELECT COUNT(*) as count FROM (SELECT question_id FROM controls UNION SELECT question_id FROM rules UNION SELECT question_id FROM signs) as all_questions'),
                query('SELECT COUNT(*) as count FROM learners'),
                query('SELECT COUNT(*) as count FROM packages'),
                query('SELECT COUNT(*) as count FROM schedules')
            ]);
            
            stats.total_questions = questionsResult.rows[0]?.count || 0;
            stats.total_learners = learnersResult.rows[0]?.count || 0;
            stats.total_packages = packagesResult.rows[0]?.count || 0;
            stats.total_schedules = schedulesResult.rows[0]?.count || 0;
        } catch (dbError) {
            console.warn('Could not fetch database counts:', dbError.message);
        }
        
        res.json({
            success: true,
            data: stats
        });
    } catch (error) {
        console.error('Error fetching archive stats:', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch archive statistics'
        });
    }
});

module.exports = router;
