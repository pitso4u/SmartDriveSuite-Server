// routes/questionsAuditRoutes.js
// Drop this file into your routes/ folder and mount it in server.js:
//   const questionsAuditRoutes = require('./routes/questionsAuditRoutes');
//   app.use('/api/audit', questionsAuditRoutes);
//
// This assumes your questions table has at least these columns:
//   question_id, question_text, option_a, option_b, option_c, option_d,
//   correct_option (value: 'A' | 'B' | 'C' | 'D'), image_url (nullable)
//
// The audit columns are added by running the migration at the bottom of this file.

const express = require('express');
const router = express.Router();
const db = require('../db');

// ─────────────────────────────────────────────
// MIGRATION — run once to add audit columns
// You can also paste this into psql directly.
// ─────────────────────────────────────────────
// ALTER TABLE questions
//   ADD COLUMN IF NOT EXISTS audit_status   VARCHAR(20)  DEFAULT 'needs_review',
//   ADD COLUMN IF NOT EXISTS audit_issues   TEXT[]       DEFAULT '{}',
//   ADD COLUMN IF NOT EXISTS audit_notes    TEXT         DEFAULT '',
//   ADD COLUMN IF NOT EXISTS audited_at     TIMESTAMP;
//
// Valid audit_status values:
//   needs_review | needs_image | invalid | fixed | ok
// ─────────────────────────────────────────────


// ─────────────────────────────────────────────
// GET /api/audit/questions
// Returns all questions with audit fields.
// Optional query params:
//   ?status=needs_review
//   ?search=keyword
// ─────────────────────────────────────────────
router.get('/questions', async (req, res) => {
    try {
        const { status, search } = req.query;

        let baseQuery = `
            SELECT
                question_id,
                question_text,
                option_a,
                option_b,
                option_c,
                option_d,
                correct_option,
                image_url,
                COALESCE(audit_status, 'needs_review')  AS audit_status,
                COALESCE(audit_issues, '{}')             AS audit_issues,
                COALESCE(audit_notes,  '')               AS audit_notes,
                audited_at
            FROM questions
        `;

        const conditions = [];
        const values = [];
        let idx = 1;

        if (status && status !== 'all') {
            conditions.push(`COALESCE(audit_status, 'needs_review') = $${idx++}`);
            values.push(status);
        }

        if (search) {
            conditions.push(`question_text ILIKE $${idx++}`);
            values.push(`%${search}%`);
        }

        if (conditions.length > 0) {
            baseQuery += ' WHERE ' + conditions.join(' AND ');
        }

        baseQuery += ' ORDER BY question_id ASC';

        const result = await db.query(baseQuery, values);

        res.json({
            success: true,
            total: result.rows.length,
            questions: result.rows
        });
    } catch (error) {
        console.error('Audit GET error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch questions', error: error.message });
    }
});


// ─────────────────────────────────────────────
// GET /api/audit/questions/summary
// Returns status counts for the dashboard bar.
// ─────────────────────────────────────────────
router.get('/questions/summary', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT
                COALESCE(audit_status, 'needs_review') AS status,
                COUNT(*) AS count
            FROM questions
            GROUP BY audit_status
            ORDER BY status
        `);

        const summary = {
            all: 0,
            needs_review: 0,
            needs_image: 0,
            invalid: 0,
            fixed: 0,
            ok: 0
        };

        result.rows.forEach(row => {
            summary[row.status] = parseInt(row.count, 10);
            summary.all += parseInt(row.count, 10);
        });

        res.json({ success: true, summary });
    } catch (error) {
        console.error('Audit summary error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch summary' });
    }
});


// ─────────────────────────────────────────────
// PUT /api/audit/questions/:id
// Save all edits to a single question.
// Body: {
//   question_text, option_a, option_b, option_c, option_d,
//   correct_option,        // 'A' | 'B' | 'C' | 'D'
//   audit_status,          // 'needs_review' | 'needs_image' | 'invalid' | 'fixed' | 'ok'
//   audit_issues,          // string[] e.g. ['Grammar / wording', 'Wrong answer']
//   audit_notes            // free text
// }
// ─────────────────────────────────────────────
router.put('/questions/:id', async (req, res) => {
    const { id } = req.params;
    const {
        question_text,
        option_a,
        option_b,
        option_c,
        option_d,
        correct_option,
        audit_status,
        audit_issues,
        audit_notes
    } = req.body;

    // Basic validation
    if (!question_text || question_text.trim().length < 5) {
        return res.status(400).json({ success: false, message: 'Question text is too short' });
    }

    const validStatuses = ['needs_review', 'needs_image', 'invalid', 'fixed', 'ok'];
    if (audit_status && !validStatuses.includes(audit_status)) {
        return res.status(400).json({ success: false, message: 'Invalid audit_status value' });
    }

    const validOptions = ['A', 'B', 'C', 'D'];
    if (correct_option && !validOptions.includes(correct_option.toUpperCase())) {
        return res.status(400).json({ success: false, message: 'correct_option must be A, B, C, or D' });
    }

    try {
        const result = await db.query(`
            UPDATE questions
            SET
                question_text  = $1,
                option_a       = $2,
                option_b       = $3,
                option_c       = $4,
                option_d       = $5,
                correct_option = $6,
                audit_status   = $7,
                audit_issues   = $8,
                audit_notes    = $9,
                audited_at     = CURRENT_TIMESTAMP
            WHERE question_id  = $10
            RETURNING question_id, audit_status, audited_at
        `, [
            question_text.trim(),
            option_a,
            option_b,
            option_c,
            option_d,
            correct_option ? correct_option.toUpperCase() : null,
            audit_status || 'needs_review',
            audit_issues || [],
            audit_notes || '',
            id
        ]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Question not found' });
        }

        res.json({
            success: true,
            message: 'Question updated',
            question: result.rows[0]
        });
    } catch (error) {
        console.error('Audit PUT error:', error);
        res.status(500).json({ success: false, message: 'Failed to update question', error: error.message });
    }
});


// ─────────────────────────────────────────────
// PATCH /api/audit/questions/:id/status
// Quick status-only update (for "Mark fixed" / "Mark invalid" buttons).
// Body: { audit_status: 'fixed' | 'invalid' | ... }
// ─────────────────────────────────────────────
router.patch('/questions/:id/status', async (req, res) => {
    const { id } = req.params;
    const { audit_status } = req.body;

    const validStatuses = ['needs_review', 'needs_image', 'invalid', 'fixed', 'ok'];
    if (!validStatuses.includes(audit_status)) {
        return res.status(400).json({ success: false, message: 'Invalid audit_status value' });
    }

    try {
        const result = await db.query(`
            UPDATE questions
            SET audit_status = $1,
                audited_at   = CURRENT_TIMESTAMP
            WHERE question_id = $2
            RETURNING question_id, audit_status
        `, [audit_status, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ success: false, message: 'Question not found' });
        }

        res.json({ success: true, question: result.rows[0] });
    } catch (error) {
        console.error('Audit PATCH status error:', error);
        res.status(500).json({ success: false, message: 'Failed to update status' });
    }
});


// ─────────────────────────────────────────────
// POST /api/audit/questions/auto-tag
// Scans all questions and auto-sets audit_status
// based on simple heuristics. Safe to run multiple
// times — only updates questions still set to NULL
// or 'needs_review' (won't overwrite your manual work).
// ─────────────────────────────────────────────
router.post('/questions/auto-tag', async (req, res) => {
    try {
        // 1. Mark questions with very short text as invalid
        const invalidResult = await db.query(`
            UPDATE questions
            SET audit_status = 'invalid',
                audit_notes  = 'Auto-tagged: question text too short',
                audited_at   = CURRENT_TIMESTAMP
            WHERE (audit_status IS NULL OR audit_status = 'needs_review')
              AND (
                question_text IS NULL
                OR LENGTH(TRIM(question_text)) < 10
                OR option_a IS NULL OR option_b IS NULL
              )
            RETURNING question_id
        `);

        // 2. Mark image-dependent questions with no image as needs_image
        const imageResult = await db.query(`
            UPDATE questions
            SET audit_status = 'needs_image',
                audit_issues = array_append(COALESCE(audit_issues, '{}'), 'Image dependent'),
                audit_notes  = COALESCE(NULLIF(audit_notes, ''), 'Auto-tagged: references image but has no image_url'),
                audited_at   = CURRENT_TIMESTAMP
            WHERE (audit_status IS NULL OR audit_status = 'needs_review')
              AND image_url IS NULL
              AND (
                question_text ILIKE '%image%'
                OR question_text ILIKE '%picture%'
                OR question_text ILIKE '%diagram%'
                OR question_text ILIKE '%figure%'
                OR question_text ILIKE '%shown%'
                OR question_text ILIKE '%illustrated%'
                OR question_text ILIKE '%refer to%'
              )
            RETURNING question_id
        `);

        res.json({
            success: true,
            message: 'Auto-tagging complete',
            tagged: {
                invalid:      invalidResult.rows.length,
                needs_image:  imageResult.rows.length
            }
        });
    } catch (error) {
        console.error('Auto-tag error:', error);
        res.status(500).json({ success: false, message: 'Auto-tagging failed', error: error.message });
    }
});


module.exports = router;
