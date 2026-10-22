const express = require('express');
const router = express.Router();
const { query } = require('../db');
const {
    parseCount,
    safeNumber,
    safeDashboardQuery,
    KPI_SQL,
    buildKpiMetrics
} = require('../utils/dashboardKpiUtils');
const { requireAdmin } = require('../middlewares/adminAuth');

// The dashboard exposes revenue, collection rates, outstanding balances and
// the list of signed-in users, so everything on it is admin-only.
//
// The one exception is `/active-admin-count`, which the admin app calls on the
// login screen to work out how many admin devices are already active. It
// returns a single number: no usernames, no device ids, no timestamps, and no
// learner data. The full session list stays behind authentication.
router.get('/active-admin-count', async (req, res) => {
    try {
        const result = await query(`
            SELECT COUNT(*) AS admin_count
            FROM active_sessions
            WHERE is_online = true
              AND (device_type = 'admin' OR LOWER(COALESCE(device_id, '')) LIKE '%admin%')
        `);

        res.json({
            adminCount: parseCount(result.rows[0]?.admin_count)
        });
    } catch (error) {
        console.error('Error fetching active admin count:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

router.use(requireAdmin);

// The full list of signed-in users. The admin dashboard uses this to show who
// is currently connected; it is behind authentication because it reveals
// usernames and device ids.
router.get('/active-sessions', async (req, res) => {
    try {
        const result = await query(`
            SELECT
                username,
                device_id,
                device_type,
                login_time,
                last_seen,
                is_online
            FROM active_sessions
            WHERE is_online = true
            ORDER BY last_seen DESC
        `);

        const connections = result.rows.map((row) => ({
            username: row.username,
            deviceId: row.device_id,
            deviceType: row.device_type,
            loginTime: row.login_time ? new Date(row.login_time).toISOString() : null,
            lastActivity: row.last_seen ? new Date(row.last_seen).toISOString() : null,
            isOnline: row.is_online
        }));

        res.json({
            totalActive: connections.length,
            connections
        });
    } catch (error) {
        console.error('Error fetching active sessions:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Get total number of learners
router.get('/total', async (req, res) => {
    try {
        const result = await query('SELECT COUNT(*) AS total FROM learners');
        res.json(parseCount(result.rows[0].total));
    } catch (error) {
        console.error('Error fetching total learners:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Get count of active packages
router.get('/packages/active/count', async (req, res) => {
    try {
        const result = await query(`
            SELECT COUNT(*) AS count 
            FROM learner_packages 
            WHERE package_completed = false
        `);
        res.json(parseCount(result.rows[0].count));
    } catch (error) {
        console.error('Error fetching active packages count:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Dashboard stats endpoint
router.get('/stats', async (req, res) => {
    try {
        const [
            totalLearnersResult,
            activePackagesResult,
            totalTestsResult,
            testsTodayResult,
            newLearnersTodayResult,
            averageScoreResult
        ] = await Promise.all([
            query('SELECT COUNT(*) AS count FROM learners'),
            query('SELECT COUNT(*) AS count FROM learner_packages WHERE package_completed = false'),
            query('SELECT COUNT(*) AS count FROM progress_tracking WHERE completion_status = true'),
            query(`
                SELECT COUNT(*) AS count 
                FROM progress_tracking 
                WHERE completion_status = true 
                  AND COALESCE(session_date, timestamp::date) = CURRENT_DATE
            `),
            query(`
                SELECT COUNT(*) AS count 
                FROM learners 
                WHERE registration_date::date = CURRENT_DATE
            `),
            query(`
                SELECT AVG(quiz_score) AS average_score
                FROM progress_tracking
                WHERE quiz_score IS NOT NULL
            `)
        ]);

        const totalLearners = parseCount(totalLearnersResult.rows[0].count);
        const activePackages = parseCount(activePackagesResult.rows[0].count);
        const totalTests = parseCount(totalTestsResult.rows[0].count);
        const testsToday = parseCount(testsTodayResult.rows[0].count);
        const newLearnersToday = parseCount(newLearnersTodayResult.rows[0].count);
        const averageScore = safeNumber(averageScoreResult.rows[0].average_score, null);

        res.json({
            totalLearners,
            activePackages,
            totalTests,
            testsToday,
            newLearnersToday,
            averageScore
        });
    } catch (error) {
        console.error('Error fetching dashboard stats:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Operational KPI dashboard
router.get('/kpis', async (req, res) => {
    const allowedRanges = new Set(['today', 'week', 'month', 'quarter']);
    const range = allowedRanges.has(req.query.range) ? req.query.range : 'today';

    try {
        const [
            payments,
            enrollments,
            cashup,
            vehicleLogs,
            vehicles,
            vehicleUsage,
            schedules,
            notifications,
            testBookings
        ] = await Promise.all([
            safeDashboardQuery(query, 'payments', KPI_SQL.payments(range)),
            safeDashboardQuery(query, 'enrollments', KPI_SQL.enrollments(range)),
            safeDashboardQuery(query, 'daily_cashup', KPI_SQL.cashup(range)),
            safeDashboardQuery(query, 'daily_vehicle_logs', KPI_SQL.vehicleLogs(range)),
            safeDashboardQuery(query, 'vehicles', KPI_SQL.vehicles()),
            safeDashboardQuery(query, 'vehicle_usage', KPI_SQL.vehicleUsage(range)),
            safeDashboardQuery(query, 'schedule', KPI_SQL.schedules(range)),
            safeDashboardQuery(query, 'notifications', KPI_SQL.notifications(range)),
            safeDashboardQuery(query, 'test_bookings', KPI_SQL.testBookings(range))
        ]);

        res.json({
            success: true,
            data: buildKpiMetrics({
                range,
                payments,
                enrollments,
                cashup,
                vehicleLogs,
                vehicles,
                vehicleUsage,
                schedules,
                notifications,
                testBookings
            })
        });
    } catch (error) {
        console.error('Error fetching dashboard KPIs:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch dashboard KPIs' });
    }
});

// Hourly activity (last 24 hours)
router.get('/hourly-activity', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                "timestamp",
                session_date,
                session_start_time,
                completion_status,
                quiz_score
            FROM progress_tracking
            WHERE COALESCE("timestamp", session_date::timestamp) >= NOW() - INTERVAL '2 days'
        `);

        const now = new Date();
        const startWindow = new Date(now.getTime() - 23 * 60 * 60 * 1000);

        const buckets = Array.from({ length: 24 }, (_, index) => {
            const bucketStart = new Date(startWindow.getTime() + index * 60 * 60 * 1000);
            const hour = bucketStart.getHours();
            const label = `${String(hour).padStart(2, '0')}:00`;
            return {
                time: label,
                bucketStart,
                sessions: 0,
                tests: 0,
                scoreSum: 0,
                scoreCount: 0
            };
        });

        const findBucketIndex = (activityDate) => {
            if (!activityDate) {
                return -1;
            }
            const diffMs = activityDate.getTime() - startWindow.getTime();
            if (diffMs < 0 || activityDate.getTime() > now.getTime()) {
                return -1;
            }
            return Math.floor(diffMs / (60 * 60 * 1000));
        };

        result.rows.forEach((row) => {
            let activityDate = null;

            if (row.timestamp) {
                activityDate = new Date(row.timestamp);
            } else if (row.session_date) {
                const timePart = row.session_start_time || '00:00:00';
                activityDate = new Date(`${row.session_date}T${timePart}`);
            }

            const bucketIndex = findBucketIndex(activityDate);
            if (bucketIndex < 0 || bucketIndex >= buckets.length) {
                return;
            }

            const bucket = buckets[bucketIndex];
            bucket.sessions += 1;
            if (row.completion_status) {
                bucket.tests += 1;
            }

            if (row.quiz_score !== null && row.quiz_score !== undefined) {
                const numericScore = Number(row.quiz_score);
                if (Number.isFinite(numericScore)) {
                    bucket.scoreSum += numericScore;
                    bucket.scoreCount += 1;
                }
            }
        });

        const hourlyData = buckets.map(({ time, sessions, tests, scoreSum, scoreCount }) => ({
            time,
            sessions,
            tests,
            avgScore: scoreCount > 0 ? Number((scoreSum / scoreCount).toFixed(1)) : 0
        }));

        res.json(hourlyData);
    } catch (error) {
        console.error('Error fetching hourly activity:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Performance trends (last 7 days)
router.get('/performance-trends', async (req, res) => {
    try {
        const result = await query(`
            SELECT 
                DATE_TRUNC('day', COALESCE("timestamp", session_date::timestamp)) AS day_bucket,
                COUNT(*) FILTER (WHERE completion_status = true) AS completed_tests,
                COUNT(*) AS total_sessions,
                AVG(quiz_score) AS average_score
            FROM progress_tracking
            WHERE COALESCE("timestamp", session_date::timestamp) >= CURRENT_DATE - INTERVAL '6 days'
            GROUP BY day_bucket
            ORDER BY day_bucket
        `);

        const today = new Date();
        const days = Array.from({ length: 7 }, (_, index) => {
            const day = new Date(today);
            day.setDate(today.getDate() - (6 - index));
            const iso = day.toISOString().split('T')[0];
            return { iso, completed_tests: 0, total_sessions: 0, average_score: null };
        });

        result.rows.forEach((row) => {
            if (!row.day_bucket) {
                return;
            }
            const isoDay = new Date(row.day_bucket).toISOString().split('T')[0];
            const dayRecord = days.find((day) => day.iso === isoDay);
            if (!dayRecord) {
                return;
            }

            dayRecord.completed_tests = parseCount(row.completed_tests);
            dayRecord.total_sessions = parseCount(row.total_sessions);
            dayRecord.average_score = safeNumber(row.average_score, null);
        });

        const response = days.map((day) => ({
            date: day.iso,
            completedTests: day.completed_tests,
            totalSessions: day.total_sessions,
            avgScore: day.average_score
        }));

        res.json(response);
    } catch (error) {
        console.error('Error fetching performance trends:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Engagement metrics
router.get('/engagement-metrics', async (req, res) => {
    try {
        const [
            totalLearnersResult,
            weeklyEngagementResult,
            monthlyEngagementResult,
            completionResult,
            averageScoreResult
        ] = await Promise.all([
            query('SELECT COUNT(*) AS count FROM learners'),
            query(`
                SELECT COUNT(DISTINCT learner_id) AS count
                FROM progress_tracking
                WHERE COALESCE("timestamp"::date, session_date) >= CURRENT_DATE - INTERVAL '6 days'
            `),
            query(`
                SELECT COUNT(DISTINCT learner_id) AS count
                FROM progress_tracking
                WHERE COALESCE("timestamp"::date, session_date) >= CURRENT_DATE - INTERVAL '29 days'
            `),
            query(`
                SELECT 
                    COUNT(*) FILTER (WHERE completion_status = true) AS completed,
                    COUNT(*) AS total
                FROM progress_tracking
            `),
            query(`
                SELECT AVG(quiz_score) AS average_score
                FROM progress_tracking
                WHERE quiz_score IS NOT NULL
            `)
        ]);

        const totalLearners = parseCount(totalLearnersResult.rows[0].count);
        const weeklyCount = parseCount(weeklyEngagementResult.rows[0].count);
        const monthlyCount = parseCount(monthlyEngagementResult.rows[0].count);
        const completed = parseCount(completionResult.rows[0].completed);
        const totalTests = parseCount(completionResult.rows[0].total);
        const overallAvgScore = safeNumber(averageScoreResult.rows[0].average_score, null);

        res.json({
            weeklyEngagement: totalLearners > 0 ? Number(((weeklyCount / totalLearners) * 100).toFixed(1)) : 0,
            monthlyEngagement: totalLearners > 0 ? Number(((monthlyCount / totalLearners) * 100).toFixed(1)) : 0,
            completionRate: totalTests > 0 ? Number(((completed / totalTests) * 100).toFixed(1)) : 0,
            overallAvgScore
        });
    } catch (error) {
        console.error('Error fetching engagement metrics:', error);
        res.status(500).json({ message: 'Internal Server Error' });
    }
});

// Active sessions (recent learner activity)

module.exports = router;
