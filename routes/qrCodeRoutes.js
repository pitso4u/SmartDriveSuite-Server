/**
 * QR Code Management Routes
 * For Instructor Tablet App - Learner QR code generation and management
 */

const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');
const { verifyToken, requireAdmin, requireInstructor } = require('../middlewares/auth');
const crypto = require('crypto');

/**
 * Generate a unique QR code payload for a learner
 */
function generateQRCode(learnerId) {
    // Option A: Simple JSON payload
    const payload = {
        lid: learnerId,
        v: 1, // version
        ts: Date.now()
    };
    
    // Base64 encode for compact representation
    return Buffer.from(JSON.stringify(payload)).toString('base64');
}

/**
 * POST /api/v1/qr-codes/generate/:learnerId
 * Generate QR code for a learner (admin only)
 */
router.post('/generate/:learnerId', verifyToken, requireAdmin, async (req, res) => {
    const learnerId = req.params.learnerId;

    try {
        // Check if learner exists
        const learnerCheck = await query(
            'SELECT learner_id, full_name, qr_code FROM learners WHERE learner_id = $1',
            [learnerId]
        );

        if (learnerCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Learner not found'
            });
        }

        const learner = learnerCheck.rows[0];

        // Generate new QR code or return existing
        let qrCode = learner.qr_code;
        
        if (!qrCode) {
            qrCode = generateQRCode(learnerId);
            
            // Update learner with QR code
            await query(
                'UPDATE learners SET qr_code = $1 WHERE learner_id = $2',
                [qrCode, learnerId]
            );

            logger.info(`QR code generated for learner ${learnerId}`);
        }

        res.status(200).json({
            status: 'success',
            message: 'QR code generated successfully',
            qrCode: qrCode,
            learnerId: learnerId,
            learnerName: learner.full_name,
            // URL format for easy scanning
            qrUrl: `smartdrive://scan?qr=${qrCode}`
        });

    } catch (error) {
        logger.error('Error generating QR code:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to generate QR code'
        });
    }
});

/**
 * POST /api/v1/qr-codes/regenerate/:learnerId
 * Regenerate QR code for a learner (admin only)
 */
router.post('/regenerate/:learnerId', verifyToken, requireAdmin, async (req, res) => {
    const learnerId = req.params.learnerId;

    try {
        // Check if learner exists
        const learnerCheck = await query(
            'SELECT learner_id, full_name FROM learners WHERE learner_id = $1',
            [learnerId]
        );

        if (learnerCheck.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Learner not found'
            });
        }

        const learner = learnerCheck.rows[0];

        // Generate new QR code
        const qrCode = generateQRCode(learnerId);
        
        // Update learner with new QR code
        await query(
            'UPDATE learners SET qr_code = $1 WHERE learner_id = $2',
            [qrCode, learnerId]
        );

        logger.info(`QR code regenerated for learner ${learnerId}`);

        res.status(200).json({
            status: 'success',
            message: 'QR code regenerated successfully',
            qrCode: qrCode,
            learnerId: learnerId,
            learnerName: learner.full_name,
            qrUrl: `smartdrive://scan?qr=${qrCode}`
        });

    } catch (error) {
        logger.error('Error regenerating QR code:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to regenerate QR code'
        });
    }
});

/**
 * POST /api/v1/qr-codes/scan
 * Decode and validate QR code, return learner info (instructor auth required)
 */
router.post('/scan', verifyToken, requireInstructor, async (req, res) => {
    const { qrCode } = req.body;

    if (!qrCode) {
        return res.status(400).json({
            status: 'error',
            message: 'qrCode is required'
        });
    }

    try {
        // Decode QR code
        let payload;
        try {
            const decoded = Buffer.from(qrCode, 'base64').toString('utf-8');
            payload = JSON.parse(decoded);
        } catch (decodeError) {
            return res.status(400).json({
                status: 'error',
                message: 'Invalid QR code format'
            });
        }

        if (!payload.lid) {
            return res.status(400).json({
                status: 'error',
                message: 'QR code does not contain learner ID'
            });
        }

        // Fetch learner details
        const learnerResult = await query(
            `SELECT l.learner_id, l.full_name, l.email, l.contact_number, 
                    l.package_type, l.total_hours, l.total_km, l.status, l.qr_code,
                    l.profile_photo, l.date_of_birth, l.emergency_contact
            FROM learners l
            WHERE l.learner_id = $1 AND l.qr_code = $2`,
            [payload.lid, qrCode]
        );

        if (learnerResult.rows.length === 0) {
            return res.status(404).json({
                status: 'error',
                message: 'Learner not found or QR code is invalid'
            });
        }

        const learner = learnerResult.rows[0];

        // Check if learner is active
        if (learner.status !== 'Active') {
            return res.status(400).json({
                status: 'error',
                message: 'Learner account is not active',
                learner: {
                    id: learner.learner_id,
                    name: learner.full_name,
                    status: learner.status
                }
            });
        }

        // Get learner's active package details
        const packageResult = await query(
            `SELECT lp.*, p.name as package_name, p.total_hours as package_hours
            FROM learner_packages lp
            LEFT JOIN packages p ON lp.package_id = p.id
            WHERE lp.learner_id = $1
            ORDER BY lp.assigned_at DESC
            LIMIT 1`,
            [learner.learner_id]
        );

        const packageInfo = packageResult.rows.length > 0 ? packageResult.rows[0] : null;

        logger.info(`QR code scanned for learner ${learner.learner_id} by instructor ${req.user.id}`);

        res.status(200).json({
            status: 'success',
            message: 'QR code validated successfully',
            learner: {
                id: learner.learner_id,
                name: learner.full_name,
                email: learner.email,
                contactNumber: learner.contact_number,
                dateOfBirth: learner.date_of_birth,
                emergencyContact: learner.emergency_contact,
                packageType: learner.package_type,
                totalHours: parseFloat(learner.total_hours || 0),
                totalKm: parseFloat(learner.total_km || 0),
                status: learner.status,
                profilePhoto: learner.profile_photo,
                package: packageInfo ? {
                    id: packageInfo.package_id,
                    name: packageInfo.package_name,
                    hours: packageInfo.package_hours,
                    assignedAt: packageInfo.assigned_at
                } : null
            }
        });

    } catch (error) {
        logger.error('Error scanning QR code:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to scan QR code'
        });
    }
});

/**
 * POST /api/v1/qr-codes/bulk-generate
 * Generate QR codes for all learners without one (admin only)
 */
router.post('/bulk-generate', verifyToken, requireAdmin, async (req, res) => {
    try {
        // Get all learners without QR codes
        const learnersResult = await query(
            'SELECT learner_id FROM learners WHERE qr_code IS NULL OR qr_code = \'\''
        );

        const results = {
            success: 0,
            failed: 0,
            total: learnersResult.rows.length
        };

        for (const learner of learnersResult.rows) {
            try {
                const qrCode = generateQRCode(learner.learner_id);
                await query(
                    'UPDATE learners SET qr_code = $1 WHERE learner_id = $2',
                    [qrCode, learner.learner_id]
                );
                results.success++;
            } catch (error) {
                logger.error(`Error generating QR code for learner ${learner.learner_id}:`, error);
                results.failed++;
            }
        }

        logger.info(`Bulk QR code generation completed: ${results.success} success, ${results.failed} failed`);

        res.status(200).json({
            status: 'success',
            message: 'Bulk QR code generation completed',
            results
        });

    } catch (error) {
        logger.error('Error in bulk QR code generation:', error);
        res.status(500).json({
            status: 'error',
            message: 'Failed to generate QR codes'
        });
    }
});

module.exports = router;

