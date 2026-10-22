/**
 * Smoke-test that every KPI query runs against the database.
 *
 * Usage:
 *   node test_kpi_queries.js [range]
 *
 * The SQL comes from utils/dashboardKpiUtils.js, so this script checks the
 * exact statements the route executes.
 */

const { query } = require('./db');
const { KPI_SQL } = require('./utils/dashboardKpiUtils');

const ALLOWED_RANGES = ['today', 'week', 'month', 'quarter'];

async function testQuery(name, sql) {
    try {
        await query(sql);
        console.log(`[PASS] ${name}`);
        return true;
    } catch (e) {
        console.error(`[FAIL] ${name}: ${e.message}`);
        return false;
    }
}

async function main() {
    const requested = process.argv[2] || 'today';
    const range = ALLOWED_RANGES.includes(requested) ? requested : 'today';

    const results = [];

    results.push(await testQuery('payments', KPI_SQL.payments(range)));
    results.push(await testQuery('enrollments', KPI_SQL.enrollments(range)));
    results.push(await testQuery('daily_cashup', KPI_SQL.cashup(range)));
    results.push(await testQuery('daily_vehicle_logs', KPI_SQL.vehicleLogs(range)));
    results.push(await testQuery('vehicles', KPI_SQL.vehicles()));
    results.push(await testQuery('vehicle_usage', KPI_SQL.vehicleUsage(range)));
    results.push(await testQuery('schedule', KPI_SQL.schedules(range)));
    results.push(await testQuery('notifications', KPI_SQL.notifications(range)));
    results.push(await testQuery('test_bookings', KPI_SQL.testBookings(range)));

    const failed = results.filter((passed) => !passed).length;
    console.log(`\n${results.length - failed}/${results.length} queries passed for range "${range}".`);

    process.exit(failed > 0 ? 1 : 0);
}

main();
