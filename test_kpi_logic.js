/**
 * Print the KPI payload the dashboard would show, using the same code the
 * route uses.
 *
 * Usage:
 *   node test_kpi_logic.js [range]
 *
 * The calculation lives in utils/dashboardKpiUtils.js so this script and
 * routes/dashboardRoutes.js can never drift apart. The unit tests in
 * __tests__/dashboardKpiUtils.test.js exercise that same module.
 */

const { query } = require('./db');
const {
    safeDashboardQuery,
    KPI_SQL,
    buildKpiMetrics
} = require('./utils/dashboardKpiUtils');

const ALLOWED_RANGES = ['today', 'week', 'month', 'quarter'];

async function main() {
    const requested = process.argv[2] || 'today';
    const range = ALLOWED_RANGES.includes(requested) ? requested : 'today';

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

    const metrics = buildKpiMetrics({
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
    });

    console.log('JSON Output: ', JSON.stringify({ success: true, data: metrics }, null, 2));

    const untracked = Object.keys(metrics.notTracked);
    if (untracked.length > 0) {
        console.log(`\nNot tracked (${untracked.length}): ${untracked.join(', ')}`);
    }

    process.exit(0);
}

main().catch((error) => {
    console.error('Caught error:', error);
    process.exit(1);
});
