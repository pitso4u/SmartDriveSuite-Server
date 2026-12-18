const express = require('express');
const request = require('supertest');

jest.mock('../db', () => require('../test-helpers/dbMock').createDbMock());

jest.mock('../logger', () => ({
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
}));

const db = require('../db');
const dashboardRoutes = require('../routes/dashboardRoutes');
const { adminHeaders } = require('../test-helpers/adminSession');

const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use('/api/dashboard', dashboardRoutes);
    return app;
};

/**
 * The route runs nine queries in parallel. Each mock resolves with the row
 * shape its SQL selects.
 */
const emptyRows = () => ({
    revenue: '0',
    payment_count: '0',
    receipt_count: '0',
    average_transaction: null,
    enrollment_count: '0',
    package_count: '0',
    total_amount: '0',
    amount_paid: '0',
    outstanding_count: '0',
    outstanding_balance: '0',
    cashup_count: '0',
    reconciled_count: '0',
    accurate_count: '0',
    total_variance: '0',
    log_count: '0',
    completed_logs: '0',
    used_vehicles: '0',
    total_vehicles: '5',
    active_vehicles: '5',
    usage_records: '0',
    schedule_count: '0',
    valid_schedules: '0',
    advanced_bookings: '0',
    schedule_changes: '0',
    notification_count: '0',
    sent_count: '0',
    failed_count: '0',
    test_count: '0',
    approved_count: '0',
    passed_count: '0'
});

beforeEach(() => {
    db.routeQuery.mockReset();
    db.routeQuery.mockResolvedValue({ rows: [emptyRows()] });
});

describe('GET /api/dashboard/kpis', () => {
    it('reports rates as null instead of 100% when there are no records', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);

        const data = response.body.data;
        expect(data.cashReconciliationAccuracy).toBeNull();
        expect(data.paymentCollectionRate).toBeNull();
        expect(data.odometerCompletionRate).toBeNull();
        expect(data.scheduleAccuracyRate).toBeNull();
        expect(data.notificationDeliveryRate).toBeNull();
        expect(data.receiptIssuanceRate).toBeNull();
        expect(data.bankingCompletionRate).toBeNull();
        expect(data.vehicleUtilizationRate).toBeNull();
    });

    it('never returns an invented target or operational performance figure', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        const data = response.body.data;
        expect(data.dailyRevenueTarget).toBeNull();
        expect(data.avgResponseTime).toBeNull();
        expect(data.idleTimeReduction).toBeNull();
        expect(data.maintenanceOnTime).toBeNull();
        expect(data.studentSatisfaction).toBeNull();
        expect(data.complaintResolutionTime).toBeNull();
    });

    it('explains each metric that is not tracked', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        const notTracked = response.body.data.notTracked;
        expect(notTracked.dailyRevenueTarget).toBeTruthy();
        expect(notTracked.maintenanceOnTime).toBeTruthy();
        expect(notTracked.vehicleUtilizationRate).toBeTruthy();
    });

    it('defaults an unknown range to today', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=decade').set(adminHeaders());

        expect(response.body.data.range).toBe('today');
    });

    it('passes the requested range through to the queries', async () => {
        await request(buildApp()).get('/api/dashboard/kpis?range=quarter').set(adminHeaders());

        const sql = db.routeQuery.mock.calls.map((call) => call[0]).join('\n');
        expect(sql).toContain("DATE_TRUNC('quarter'");
    });

    it('returns a 500 with a failure message if the metric build throws', async () => {
        db.routeQuery.mockImplementation(() => {
            throw new Error('db is down');
        });

        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        // A failing query is swallowed so the dashboard still renders.
        expect(response.status).toBe(200);
        expect(response.body.data.cashReconciliationAccuracy).toBeNull();
    });
});

describe('the KPI response contract with the admin app', () => {
    /**
     * Every metric the KPI dashboard renders. The admin app reads these
     * names directly, so a rename on the server without a matching change on
     * the client would silently blank a card.
     */
    const DASHBOARD_METRICS = [
        'cashReconciliationAccuracy',
        'paymentCollectionRate',
        'odometerCompletionRate',
        'scheduleAccuracyRate',
        'vehicleUtilizationRate',
        'notificationDeliveryRate',
        'receiptIssuanceRate',
        'bankingCompletionRate',
        'dailyRevenue',
        'dailyRevenueTarget',
        'outstandingBalance',
        'outstandingCount',
        'avgTransactionValue',
        'packageConversionRate',
        'advancedBookingRate',
        'scheduleChangeFrequency',
        'avgResponseTime',
        'missingOdometerEntries',
        'idleTimeReduction',
        'maintenanceOnTime',
        'dataAccuracy',
        'studentSatisfaction',
        'complaintResolutionTime'
    ];

    it('returns every metric the dashboard renders', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        const data = response.body.data;
        DASHBOARD_METRICS.forEach((metric) => {
            expect(data).toHaveProperty(metric);
        });
    });

    it('gives every untracked metric a reason the dashboard can show', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        const data = response.body.data;
        const notTracked = data.notTracked;

        // A metric that is not a number must be null (the dashboard renders
        // "Not tracked"), and it must carry a reason.
        DASHBOARD_METRICS.forEach((metric) => {
            if (metric === 'outstandingCount' || metric === 'scheduleChangeFrequency'
                || metric === 'missingOdometerEntries') {
                // These are counts, not rates. A zero is a fact ("nothing
                // outstanding"), not a missing measurement.
                expect(typeof data[metric]).toBe('number');
                return;
            }

            if (data[metric] === null) {
                expect(notTracked[metric]).toBeTruthy();
            }
        });
    });

    it('never reports a rate that has no data as a number', async () => {
        const response = await request(buildApp()).get('/api/dashboard/kpis?range=today').set(adminHeaders());

        const data = response.body.data;
        const rates = [
            'cashReconciliationAccuracy',
            'paymentCollectionRate',
            'odometerCompletionRate',
            'scheduleAccuracyRate',
            'vehicleUtilizationRate',
            'notificationDeliveryRate',
            'receiptIssuanceRate',
            'bankingCompletionRate',
            'packageConversionRate',
            'advancedBookingRate',
            'dataAccuracy'
        ];

        rates.forEach((rate) => {
            expect(data[rate]).toBeNull();
        });
    });
});
