const express = require('express');
const router = express.Router();
const { query } = require('../db');
const logger = require('../logger');

// Helper: map DB row to API-friendly shape (letters for correct_option, image_url)
function mapRow(r, req) {
    const hostPrefix = req.protocol + '://' + req.get('host');
    const img = r.image_url && String(r.image_url).trim() ? String(r.image_url).trim() : null;
    const imageUrl = img ? (img.startsWith('http') || img.startsWith('/') ? img : `${hostPrefix}/api/uploads/${img}`) : null;

    const correct = (v => {
        if (v == null) return null;
        const s = String(v).trim();
        if (/^[1-4]$/.test(s)) return ({'1':'A','2':'B','3':'C','4':'D'})[s];
        if (/^[ABCD]$/i.test(s)) return s.toUpperCase();
        return s;
    })(r.correct_option);

    return Object.assign({}, r, {
        option_a: r.option1 || r.option_a || null,
        option_b: r.option2 || r.option_b || null,
        option_c: r.option3 || r.option_c || null,
        option_d: r.option4 || r.option_d || null,
        correct_option: correct,
        image_url: imageUrl
    });
}

// GET /questions - list questions with optional filters
router.get('/questions', async (req, res) => {
    try {
        const { status, q, limit } = req.query;
        let sql = 'SELECT * FROM questions';
        const params = [];
        const where = [];

        if (status) {
            params.push(status);
            where.push(`audit_status = $${params.length}`);
        }

        if (q) {
            params.push(`%${q}%`);
            where.push(`(question_text ILIKE $${params.length} OR option1 ILIKE $${params.length} OR option2 ILIKE $${params.length} OR option3 ILIKE $${params.length} OR option4 ILIKE $${params.length})`);
        }

        if (where.length) sql += ' WHERE ' + where.join(' AND ');

        sql += ' ORDER BY question_id ASC';

        if (limit && Number(limit) > 0) {
            params.push(Number(limit));
            sql += ` LIMIT $${params.length}`;
        }

        const result = await query(sql, params);
        const hostPrefix = req.protocol + '://' + req.get('host');
        const mapped = result.rows.map(r => mapRow(r, req));

        res.json({ success: true, questions: mapped });
    } catch (err) {
        logger.error('Error fetching audit questions:', err);
        res.status(500).json({ success: false, message: 'Error fetching audit questions' });
    }
});

// PUT /questions/:id - update full question and audit fields
router.put('/questions/:id', async (req, res) => {
    const id = Number(req.params.id);
    const {
        question_text,
        option1,
        option2,
        option3,
        option4,
        correct_option,
        audit_status,
        audit_issues,
        audit_notes,
        option_a, option_b, option_c, option_d
    } = req.body;

    // Accept UI option_a names by falling back
    const opt1 = option1 ?? option_a ?? null;
    const opt2 = option2 ?? option_b ?? null;
    const opt3 = option3 ?? option_c ?? null;
    const opt4 = option4 ?? option_d ?? null;

    // Convert lettered correct_option (A/B/C/D) to numeric where needed
    let corr = correct_option ?? req.body.correct_option ?? null;
    if (corr && typeof corr === 'string' && /^[ABCD]$/i.test(corr)) {
        corr = ({'A':'1','B':'2','C':'3','D':'4'})[corr.toUpperCase()];
    }

    try {
        const sql = `UPDATE questions SET
            question_text = $1,
            option1 = $2,
            option2 = $3,
            option3 = $4,
            option4 = $5,
            correct_option = $6,
            audit_status = $7,
            audit_issues = $8,
            audit_notes = $9,
            audited_at = CURRENT_TIMESTAMP
            WHERE question_id = $10 RETURNING *`;

        const params = [
            String(question_text || ''),
            String(opt1 || ''),
            String(opt2 || ''),
            String(opt3 || ''),
            String(opt4 || ''),
            String(corr || ''),
            audit_status || null,
            audit_issues || null,
            audit_notes || null,
            id
        ];

        const result = await query(sql, params);
        if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Question not found' });
        const mapped = mapRow(result.rows[0], req);
        res.json({ success: true, question: mapped });
    } catch (err) {
        logger.error('Error updating audited question:', err);
        res.status(500).json({ success: false, message: 'Error updating question' });
    }
});

// PATCH /questions/:id - quick actions (markFixed, markInvalid)
router.patch('/questions/:id', async (req, res) => {
    const id = Number(req.params.id);
    const { action } = req.body;

    try {
        if (action === 'markFixed') {
            const result = await query('UPDATE questions SET audit_status = $1, audited_at = CURRENT_TIMESTAMP WHERE question_id = $2 RETURNING *', ['fixed', id]);
            const mapped = mapRow(result.rows[0], req);
            return res.json({ success: true, question: mapped });
        }
        if (action === 'markInvalid') {
            const result = await query('UPDATE questions SET audit_status = $1, audited_at = CURRENT_TIMESTAMP WHERE question_id = $2 RETURNING *', ['invalid', id]);
            const mapped = mapRow(result.rows[0], req);
            return res.json({ success: true, question: mapped });
        }

        res.status(400).json({ success: false, message: 'Unknown action' });
    } catch (err) {
        logger.error('Error patching audit question:', err);
        res.status(500).json({ success: false, message: 'Error patching question' });
    }
});

// POST /auto-tag - simple server-side scan to pre-flag issues
router.post('/auto-tag', async (req, res) => {
    try {
        // Example simple scan: flag questions missing image when they reference one in text
        const scanSql = `SELECT question_id, question_text, image_url FROM questions`;
        const all = await query(scanSql);
        const updates = [];

        for (const row of all.rows) {
            const issues = [];
            if (!row.image_url || row.image_url.trim() === '') {
                // if question text mentions 'image' but image_url missing, flag it
                if (row.question_text && /image|photo|picture/i.test(row.question_text)) {
                    issues.push('missing_image');
                }
            } else {
                // if image_url exists but seems broken pattern, flag for manual check
                if (row.image_url && row.image_url.startsWith('http') && row.image_url.includes('example.com')) {
                    issues.push('check_image');
                }
            }

            const issueStr = issues.length ? issues.join(',') : null;
            updates.push({ id: row.question_id, issues: issueStr });
        }

        // Batch update (simple loop)
        for (const u of updates) {
            await query('UPDATE questions SET audit_issues = $1 WHERE question_id = $2', [u.issues, u.id]);
        }

        // derive simple tagged counts
        const tagged = { invalid: 0, needs_image: 0, other: 0 };
        for (const u of updates) {
            if (!u.issues) continue;
            const issues = u.issues.split(',').map(s=>s.trim());
            if (issues.includes('missing_image')) tagged.needs_image++;
            if (issues.includes('check_image')) tagged.invalid++; // reuse as heuristic
            if (!['missing_image','check_image'].some(k=>issues.includes(k))) tagged.other++;
        }

        res.json({ success: true, tagged, scanned: all.rows.length });
    } catch (err) {
        logger.error('Error running auto-tag scan:', err);
        res.status(500).json({ success: false, message: 'Error running auto-tag' });
    }
});

// Compatibility: POST /questions/auto-tag (audit-tool expects this path)
router.post('/questions/auto-tag', async (req, res) => {
    // delegate to existing handler logic by reusing the same code
    try {
        const scanSql = `SELECT question_id, question_text, image_url FROM questions`;
        const all = await query(scanSql);
        const updates = [];

        for (const row of all.rows) {
            const issues = [];
            if (!row.image_url || row.image_url.trim() === '') {
                if (row.question_text && /image|photo|picture/i.test(row.question_text)) {
                    issues.push('missing_image');
                }
            } else {
                if (row.image_url && row.image_url.startsWith('http') && row.image_url.includes('example.com')) {
                    issues.push('check_image');
                }
            }
            const issueStr = issues.length ? issues.join(',') : null;
            updates.push({ id: row.question_id, issues: issueStr });
        }

        for (const u of updates) {
            await query('UPDATE questions SET audit_issues = $1 WHERE question_id = $2', [u.issues, u.id]);
        }

        const tagged = { invalid: 0, needs_image: 0, other: 0 };
        for (const u of updates) {
            if (!u.issues) continue;
            const issues = u.issues.split(',').map(s=>s.trim());
            if (issues.includes('missing_image')) tagged.needs_image++;
            if (issues.includes('check_image')) tagged.invalid++;
            if (!['missing_image','check_image'].some(k=>issues.includes(k))) tagged.other++;
        }

        res.json({ success: true, tagged, scanned: all.rows.length });
    } catch (err) {
        logger.error('Error running auto-tag scan (compat):', err);
        res.status(500).json({ success: false, message: 'Error running auto-tag' });
    }
});

// GET /questions/summary - provide counts by status (audit-tool expects this)
router.get('/questions/summary', async (req, res) => {
    try {
        const result = await query(`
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
        logger.error('Error fetching audit summary:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch summary' });
    }
});

// PATCH /questions/:id/status - quick status update (audit-tool expects this path)
router.patch('/questions/:id/status', async (req, res) => {
    const id = Number(req.params.id);
    const { audit_status } = req.body;
    const validStatuses = ['needs_review', 'needs_image', 'invalid', 'fixed', 'ok'];
    if (!validStatuses.includes(audit_status)) {
        return res.status(400).json({ success: false, message: 'Invalid audit_status value' });
    }
    try {
        const result = await query(`
            UPDATE questions
            SET audit_status = $1,
                audited_at   = CURRENT_TIMESTAMP
            WHERE question_id = $2
            RETURNING question_id, audit_status
        `, [audit_status, id]);

        if (result.rows.length === 0) return res.status(404).json({ success: false, message: 'Question not found' });
        res.json({ success: true, question: result.rows[0] });
    } catch (error) {
        logger.error('Error updating status:', error);
        res.status(500).json({ success: false, message: 'Failed to update status' });
    }
});

module.exports = router;
