const express = require('express');
const router = express.Router();
const { query } = require('../db');

const parseCount = (value) => {
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : 0;
};

const safeNumber = (value, fallback = 0) => {
    if (value === null || value === undefined) {
        return fallback;
    }
    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : fallback;
};

const getSingleValue = (rows, key, fallback = 0) => {
    if (!rows?.length) {
        return fallback;
    }
    return safeNumber(rows[0][key], fallback);
};

const round = (value, decimals = 1) => {
    const numeric = safeNumber(value, 0);
    return Number(numeric.toFixed(decimals));
};

const percentage = (part, total, decimals = 1) => {
    const numericTotal = safeNumber(total, 0);
    if (numericTotal <= 0) {
        return 0;
    }
    return round((safeNumber(part, 0) / numericTotal) * 100, decimals);
};

const getDateCondition = (column, range = 'today') => {
    switch (range) {
        case 'week':
            return `${column} >= DATE_TRUNC('week', CURRENT_DATE)::date`;
        case 'month':
            return `${column} >= DATE_TRUNC('month', CURRENT_DATE)::date`;
        case 'quarter':
            return `${column} >= DATE_TRUNC('quarter', CURRENT_DATE)::date`;
        case 'today':
        default:
            return `${column} = CURRENT_DATE`;
    }
};

const safeDashboardQuery = async (label, sql, fallback = {}) => {
    try {
        const result = await query(sql);
        return result.rows[0] || fallback;
    } catch (error) {
        console.warn(`Dashboard KPI query failed for ${label}:`, error.message);
        return fallback;
    }
};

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
            schedules,
            notifications,
            testBookings
        ] = await Promise.all([
            safeDashboardQuery('payments', `
                SELECT
                    COALESCE(SUM(amount), 0) AS revenue,
                    COUNT(*) AS payment_count,
                    COUNT(*) FILTER (WHERE receipt_number IS NOT NULL AND receipt_number <> '') AS receipt_count,
                    AVG(amount) AS average_transaction
                FROM payments
                WHERE ${getDateCondition('payment_date', range)}
                  AND COALESCE(is_duplicate, false) = false
            `),
            safeDashboardQuery('enrollments', `
                SELECT
                    COUNT(*) AS enrollment_count,
                    COUNT(*) FILTER (WHERE package_id IS NOT NULL) AS package_count,
                    COALESCE(SUM(total_amount), 0) AS total_amount,
                    COALESCE(SUM(amount_paid), 0) AS amount_paid,
                    COUNT(*) FILTER (WHERE COALESCE(amount_paid, 0) < COALESCE(total_amount, 0)) AS outstanding_count,
                    COALESCE(SUM(GREATEST(COALESCE(total_amount, 0) - COALESCE(amount_paid, 0), 0)), 0) AS outstanding_balance
                FROM enrollments
                WHERE ${getDateCondition('enrollment_date', range)}
            `),
            safeDashboardQuery('daily_cashup', `
                SELECT
                    COUNT(*) AS cashup_count,
                    COUNT(*) FILTER (WHERE reconciled = true) AS reconciled_count,
                    COALESCE(SUM(ABS(COALESCE(variance, 0))), 0) AS total_variance
                FROM daily_cashup
                WHERE ${getDateCondition('cashup_date', range)}
            `),
            safeDashboardQuery('daily_vehicle_logs', `
                SELECT
                    COUNT(*) AS log_count,
                    COUNT(*) FILTER (WHERE closing_km IS NOT NULL) AS completed_logs,
                    COUNT(DISTINCT vehicle_id) AS used_vehicles
                FROM daily_vehicle_logs
                WHERE ${getDateCondition('log_date', range)}
            `),
            safeDashboardQuery('vehicles', `
                SELECT
                    COUNT(*) AS total_vehicles,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) IN ('active', 'available', 'in_use')) AS active_vehicles
                FROM vehicles
            `),
            safeDashboardQuery('schedule', `
                SELECT
                    COUNT(*) AS schedule_count,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'canceled', 'no show')) AS valid_schedules,
                    COUNT(*) FILTER (WHERE created_at::date < session_date::date) AS advanced_bookings,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) IN ('cancelled', 'canceled', 'rescheduled')) AS schedule_changes
                FROM schedule
                WHERE ${getDateCondition('session_date', range)}
            `),
            safeDashboardQuery('notifications', `
                SELECT
                    COUNT(*) AS notification_count,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) = 'sent') AS sent_count,
                    COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) = 'failed') AS failed_count
                FROM notifications
                WHERE ${getDateCondition('sent_date::date', range)}
            `),
            safeDashboardQuery('test_bookings', `
                SELECT
                    COUNT(*) AS test_count,
                    COUNT(*) FILTER (WHERE instructor_approved = true AND office_consultation_completed = true) AS approved_count,
                    COUNT(*) FILTER (WHERE result = 'Pass') AS passed_count
                FROM test_bookings
                WHERE ${getDateCondition('test_date', range)}
            `)
        ]);

        const revenue = safeNumber(payments.revenue);
        const paymentCount = parseCount(payments.payment_count);
        const receiptCount = parseCount(payments.receipt_count);
        const totalAmount = safeNumber(enrollments.total_amount);
        const amountPaid = safeNumber(enrollments.amount_paid);
        const enrollmentCount = parseCount(enrollments.enrollment_count);
        const packageCount = parseCount(enrollments.package_count);
        const cashupCount = parseCount(cashup.cashup_count);
        const reconciledCount = parseCount(cashup.reconciled_count);
        const logCount = parseCount(vehicleLogs.log_count);
        const completedLogs = parseCount(vehicleLogs.completed_logs);
        const totalVehicles = parseCount(vehicles.total_vehicles);
        const usedVehicles = parseCount(vehicleLogs.used_vehicles);
        const scheduleCount = parseCount(schedules.schedule_count);
        const validSchedules = parseCount(schedules.valid_schedules);
        const advancedBookings = parseCount(schedules.advanced_bookings);
        const notificationCount = parseCount(notifications.notification_count);
        const sentCount = parseCount(notifications.sent_count);

        const alerts = [];
        const outstandingCount = parseCount(enrollments.outstanding_count);
        if (outstandingCount > 0) {
            alerts.push({
                severity: 'medium',
                title: 'Outstanding balances',
                message: `${outstandingCount} account(s) still have unpaid balances for this range.`,
                time: 'Now'
            });
        }
        if (parseCount(notifications.failed_count) > 0) {
            alerts.push({
                severity: 'high',
                title: 'Failed notifications',
                message: `${parseCount(notifications.failed_count)} notification(s) failed to send.`,
                time: 'Now'
            });
        }
        if (logCount > completedLogs) {
            alerts.push({
                severity: 'medium',
                title: 'Open vehicle logs',
                message: `${logCount - completedLogs} vehicle log(s) still need closing odometer entries.`,
                time: 'Now'
            });
        }

        res.json({
            success: true,
            data: {
                range,
                cashReconciliationAccuracy: cashupCount ? percentage(reconciledCount, cashupCount) : 100,
                paymentCollectionRate: totalAmount ? percentage(amountPaid, totalAmount) : 100,
                odometerCompletionRate: logCount ? percentage(completedLogs, logCount) : 100,
                scheduleAccuracyRate: scheduleCount ? percentage(validSchedules, scheduleCount) : 100,
                vehicleUtilizationRate: totalVehicles ? percentage(usedVehicles, totalVehicles) : 0,
                notificationDeliveryRate: notificationCount ? percentage(sentCount, notificationCount) : 100,
                receiptIssuanceRate: paymentCount ? percentage(receiptCount, paymentCount) : 100,
                bankingCompletionRate: cashupCount ? percentage(reconciledCount, cashupCount) : 100,
                dailyRevenue: round(revenue, 2),
                dailyRevenueTarget: 0,
                outstandingBalance: round(enrollments.outstanding_balance, 2),
                outstandingCount,
                avgTransactionValue: round(payments.average_transaction, 2),
                packageConversionRate: enrollmentCount ? percentage(packageCount, enrollmentCount) : 0,
                advancedBookingRate: scheduleCount ? percentage(advancedBookings, scheduleCount) : 0,
                scheduleChangeFrequency: parseCount(schedules.schedule_changes),
                avgResponseTime: 0,
                missingOdometerEntries: Math.max(logCount - completedLogs, 0),
                idleTimeReduction: 0,
                maintenanceOnTime: 100,
                dataAccuracy: round(([
                    cashupCount ? percentage(reconciledCount, cashupCount) : 100,
                    logCount ? percentage(completedLogs, logCount) : 100,
                    paymentCount ? percentage(receiptCount, paymentCount) : 100
                ].reduce((sum, value) => sum + value, 0)) / 3),
                studentSatisfaction: 0,
                complaintResolutionTime: 0,
                pendingTestApprovals: Math.max(parseCount(testBookings.test_count) - parseCount(testBookings.approved_count), 0),
                testPassRate: parseCount(testBookings.test_count) ? percentage(testBookings.passed_count, testBookings.test_count) : 0,
                alerts
            }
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
router.get('/active-sessions', async (req, res) => {
    try {
        // Get active sessions from active_sessions table where is_online = true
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

module.exports = router;
