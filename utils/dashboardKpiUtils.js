/**
 * Shared helpers for the operational KPI dashboard.
 *
 * Everything the `/api/dashboard/kpis` route needs to turn raw query results
 * into dashboard metrics lives here, so that the route, the standalone test
 * scripts and the unit tests all exercise exactly the same logic.
 *
 * Two rules drive the design:
 *
 *  1. A metric is only reported when the available data supports it. A rate
 *     with no denominator (no rows in the selected range) is reported as
 *     `null` - "Not tracked" - rather than as 0% or 100%. Reporting 100%
 *     for "no cash-ups were reconciled" claims a perfect result for a period
 *     in which nothing was recorded.
 *
 *  2. No metric, target or operational figure is invented. Metrics without a
 *     reliable data source stay `null` and are listed in `notTracked` with the
 *     reason, so the dashboard can say why instead of showing a placeholder.
 */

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

/**
 * Run a dashboard query without letting one failing table break the whole
 * dashboard. A failed query yields an empty result, which every metric below
 * treats as "no data" (and therefore "Not tracked") rather than as zero.
 */
const safeDashboardQuery = async (queryFn, label, sql, fallback = {}) => {
    try {
        const result = await queryFn(sql);
        return result.rows[0] || fallback;
    } catch (error) {
        console.warn(`Dashboard KPI query failed for ${label}:`, error.message);
        return fallback;
    }
};

/**
 * The SQL behind every KPI. Kept in one place so the route, the query smoke
 * test and the unit tests cannot drift apart.
 */
const KPI_SQL = {
    payments: (range) => `
        SELECT
            COALESCE(SUM(amount), 0) AS revenue,
            COUNT(*) AS payment_count,
            COUNT(*) FILTER (WHERE receipt_number IS NOT NULL AND receipt_number <> '') AS receipt_count,
            AVG(amount) AS average_transaction
        FROM payments
        WHERE ${getDateCondition('payment_date', range)}
          AND COALESCE(is_duplicate, false) = false
    `,
    enrollments: (range) => `
        SELECT
            COUNT(*) AS enrollment_count,
            COUNT(*) FILTER (WHERE package_id IS NOT NULL) AS package_count,
            COALESCE(SUM(total_amount), 0) AS total_amount,
            COALESCE(SUM(amount_paid), 0) AS amount_paid,
            COUNT(*) FILTER (WHERE COALESCE(amount_paid, 0) < COALESCE(total_amount, 0)) AS outstanding_count,
            COALESCE(SUM(GREATEST(COALESCE(total_amount, 0) - COALESCE(amount_paid, 0), 0)), 0) AS outstanding_balance
        FROM enrollments
        WHERE ${getDateCondition('enrollment_date', range)}
    `,
    cashup: (range) => `
        SELECT
            COUNT(*) AS cashup_count,
            COUNT(*) FILTER (WHERE reconciled = true) AS reconciled_count,
            COUNT(*) FILTER (WHERE reconciled = true AND variance IS NOT NULL AND variance = 0) AS accurate_count,
            COALESCE(SUM(ABS(COALESCE(variance, 0))), 0) AS total_variance
        FROM daily_cashup
        WHERE ${getDateCondition('cashup_date', range)}
    `,
    vehicleLogs: (range) => `
        SELECT
            COUNT(*) AS log_count,
            COUNT(*) FILTER (WHERE closing_km IS NOT NULL) AS completed_logs,
            COUNT(DISTINCT vehicle_id) AS used_vehicles
        FROM daily_vehicle_logs
        WHERE ${getDateCondition('log_date', range)}
    `,
    vehicles: () => `
        SELECT
            COUNT(*) AS total_vehicles,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) IN ('active', 'available', 'in_use')) AS active_vehicles
        FROM vehicles
    `,
    /**
     * Vehicle usage for the range. `daily_vehicle_logs` alone is not a
     * reliable source (it is not populated in practice), so usage is gathered
     * from every table that actually records a vehicle against a dated
     * activity: lessons, daily vehicle logs and test bookings.
     */
    vehicleUsage: (range) => `
        SELECT
            COUNT(*) AS usage_records,
            COUNT(DISTINCT vehicle_id) AS used_vehicles
        FROM (
            SELECT ld.vehicle_id
            FROM lesson_details ld
            JOIN schedule s ON ld.schedule_id = s.schedule_id
            WHERE ld.vehicle_id IS NOT NULL
              AND ${getDateCondition('s.session_date', range)}
            UNION ALL
            SELECT dvl.vehicle_id
            FROM daily_vehicle_logs dvl
            WHERE dvl.vehicle_id IS NOT NULL
              AND ${getDateCondition('dvl.log_date', range)}
            UNION ALL
            SELECT tb.vehicle_id
            FROM test_bookings tb
            WHERE tb.vehicle_id IS NOT NULL
              AND ${getDateCondition('tb.test_date', range)}
        ) usage
    `,
    schedules: (range) => `
        SELECT
            COUNT(*) AS schedule_count,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) NOT IN ('cancelled', 'canceled', 'no show')) AS valid_schedules,
            COUNT(*) FILTER (WHERE created_at::date < session_date::date) AS advanced_bookings,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) IN ('cancelled', 'canceled', 'rescheduled')) AS schedule_changes
        FROM schedule
        WHERE ${getDateCondition('session_date', range)}
    `,
    notifications: (range) => `
        SELECT
            COUNT(*) AS notification_count,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) = 'sent') AS sent_count,
            COUNT(*) FILTER (WHERE LOWER(COALESCE(status, '')) = 'failed') AS failed_count
        FROM notifications
        WHERE ${getDateCondition('sent_date::date', range)}
    `,
    testBookings: (range) => `
        SELECT
            COUNT(*) AS test_count,
            COUNT(*) FILTER (WHERE instructor_approved = true AND office_consultation_completed = true) AS approved_count,
            COUNT(*) FILTER (WHERE result = 'Pass') AS passed_count
        FROM test_bookings
        WHERE ${getDateCondition('test_date', range)}
    `
};

/**
 * Metrics that are deliberately not reported because the system has no
 * reliable source for them. The reason is surfaced in the API response so the
 * dashboard can state it rather than show a placeholder value.
 */
const UNSUPPORTED_METRIC_REASONS = {
    dailyRevenueTarget: 'No revenue target is configured anywhere in the system.',
    avgResponseTime: 'No source data records request or response timing.',
    idleTimeReduction: 'No source data records vehicle idle time.',
    maintenanceOnTime: 'No maintenance schedule history is recorded, so on-time performance cannot be calculated.',
    studentSatisfaction: 'No learner survey or rating data is collected.',
    complaintResolutionTime: 'No complaint records are captured.'
};

/**
 * True when the query behind a source succeeded. A failed query returns an
 * empty object, so the absence of a key means "the query failed" rather than
 * "the table is empty".
 */
const hasSource = (source, key) => Boolean(source)
    && Object.prototype.hasOwnProperty.call(source, key);

/**
 * Turn the raw query results into the dashboard metric payload.
 *
 * Every returned metric is either a number or `null`. `null` means "Not
 * tracked" and is explained in the `notTracked` map.
 */
const buildKpiMetrics = ({
    range = 'today',
    payments = {},
    enrollments = {},
    cashup = {},
    vehicleLogs = {},
    vehicles = {},
    schedules = {},
    notifications = {},
    testBookings = {},
    vehicleUsage = {}
} = {}) => {
    const revenue = safeNumber(payments.revenue);
    const paymentCount = parseCount(payments.payment_count);
    const receiptCount = parseCount(payments.receipt_count);
    const totalAmount = safeNumber(enrollments.total_amount);
    const amountPaid = safeNumber(enrollments.amount_paid);
    const enrollmentCount = parseCount(enrollments.enrollment_count);
    const packageCount = parseCount(enrollments.package_count);
    const cashupCount = parseCount(cashup.cashup_count);
    const reconciledCount = parseCount(cashup.reconciled_count);
    const accurateCount = parseCount(cashup.accurate_count);
    const logCount = parseCount(vehicleLogs.log_count);
    const completedLogs = parseCount(vehicleLogs.completed_logs);
    const activeVehicles = parseCount(vehicles.active_vehicles);
    const usageRecords = parseCount(vehicleUsage.usage_records);
    const usedVehicles = parseCount(vehicleUsage.used_vehicles);
    const scheduleCount = parseCount(schedules.schedule_count);
    const validSchedules = parseCount(schedules.valid_schedules);
    const advancedBookings = parseCount(schedules.advanced_bookings);
    const notificationCount = parseCount(notifications.notification_count);
    const sentCount = parseCount(notifications.sent_count);
    const failedCount = parseCount(notifications.failed_count);
    const testCount = parseCount(testBookings.test_count);
    const approvedCount = parseCount(testBookings.approved_count);
    const passedCount = parseCount(testBookings.passed_count);
    const outstandingCount = parseCount(enrollments.outstanding_count);

    // A rate is only reported when it has a denominator. Without one there is
    // nothing to measure, so the metric stays untracked rather than claiming
    // a perfect (or empty) score.
    const cashReconciliationAccuracy = cashupCount > 0
        ? percentage(accurateCount, cashupCount)
        : null;
    const bankingCompletionRate = cashupCount > 0
        ? percentage(reconciledCount, cashupCount)
        : null;
    const paymentCollectionRate = totalAmount > 0
        ? percentage(amountPaid, totalAmount)
        : null;
    const odometerCompletionRate = logCount > 0
        ? percentage(completedLogs, logCount)
        : null;
    const scheduleAccuracyRate = scheduleCount > 0
        ? percentage(validSchedules, scheduleCount)
        : null;
    const notificationDeliveryRate = notificationCount > 0
        ? percentage(sentCount, notificationCount)
        : null;
    const receiptIssuanceRate = paymentCount > 0
        ? percentage(receiptCount, paymentCount)
        : null;
    const packageConversionRate = enrollmentCount > 0
        ? percentage(packageCount, enrollmentCount)
        : null;
    const advancedBookingRate = scheduleCount > 0
        ? percentage(advancedBookings, scheduleCount)
        : null;
    const testPassRate = testCount > 0
        ? percentage(passedCount, testCount)
        : null;

    // Vehicle utilisation is only meaningful when vehicles were actually used
    // during the range and there is an active fleet to measure them against.
    const vehicleUtilizationRate = usageRecords > 0 && activeVehicles > 0
        ? percentage(usedVehicles, activeVehicles)
        : null;

    // Data accuracy is the average of the rates that could be measured. Only
    // the measured rates contribute - an unmeasured rate must not dilute the
    // result by counting as a perfect score.
    const measuredAccuracyRates = [
        cashReconciliationAccuracy,
        odometerCompletionRate,
        receiptIssuanceRate
    ].filter((value) => value !== null);

    const dataAccuracy = measuredAccuracyRates.length > 0
        ? round(measuredAccuracyRates.reduce((sum, value) => sum + value, 0) / measuredAccuracyRates.length)
        : null;

    const metrics = {
        range,

        // Rates
        cashReconciliationAccuracy,
        paymentCollectionRate,
        odometerCompletionRate,
        scheduleAccuracyRate,
        vehicleUtilizationRate,
        notificationDeliveryRate,
        receiptIssuanceRate,
        bankingCompletionRate,
        packageConversionRate,
        advancedBookingRate,
        testPassRate,
        dataAccuracy,

        // Amounts and counts
        dailyRevenue: hasSource(payments, 'revenue') ? round(revenue, 2) : null,
        outstandingBalance: hasSource(enrollments, 'outstanding_balance')
            ? round(enrollments.outstanding_balance, 2)
            : null,
        outstandingCount: hasSource(enrollments, 'outstanding_count') ? outstandingCount : null,
        avgTransactionValue: payments.average_transaction === null || payments.average_transaction === undefined
            ? null
            : round(payments.average_transaction, 2),
        scheduleChangeFrequency: hasSource(schedules, 'schedule_changes')
            ? parseCount(schedules.schedule_changes)
            : null,
        missingOdometerEntries: hasSource(vehicleLogs, 'log_count')
            ? Math.max(logCount - completedLogs, 0)
            : null,
        pendingTestApprovals: hasSource(testBookings, 'test_count')
            ? Math.max(testCount - approvedCount, 0)
            : null,

        // Metrics the system cannot currently measure.
        dailyRevenueTarget: null,
        avgResponseTime: null,
        idleTimeReduction: null,
        maintenanceOnTime: null,
        studentSatisfaction: null,
        complaintResolutionTime: null
    };

    // Explain every metric that is not reported, so the dashboard can say
    // "Not tracked" and why instead of showing a blank or a zero.
    const notTracked = {};

    Object.keys(UNSUPPORTED_METRIC_REASONS).forEach((metric) => {
        if (metrics[metric] === null) {
            notTracked[metric] = UNSUPPORTED_METRIC_REASONS[metric];
        }
    });

    Object.keys(metrics).forEach((metric) => {
        if (metric === 'range' || metric === 'notTracked') {
            return;
        }
        if (metrics[metric] === null && !notTracked[metric]) {
            notTracked[metric] = 'No records for the selected period, so this metric cannot be calculated.';
        }
    });

    const alerts = [];

    if (outstandingCount > 0) {
        alerts.push({
            severity: 'medium',
            title: 'Outstanding balances',
            message: `${outstandingCount} account(s) still have unpaid balances for this range.`,
            time: 'Now'
        });
    }

    if (failedCount > 0) {
        alerts.push({
            severity: 'high',
            title: 'Failed notifications',
            message: `${failedCount} notification(s) failed to send.`,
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

    return {
        ...metrics,
        notTracked,
        alerts
    };
};

module.exports = {
    parseCount,
    safeNumber,
    getSingleValue,
    round,
    percentage,
    getDateCondition,
    safeDashboardQuery,
    KPI_SQL,
    UNSUPPORTED_METRIC_REASONS,
    buildKpiMetrics
};
