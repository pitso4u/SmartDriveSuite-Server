const {
    parseCount,
    safeNumber,
    round,
    percentage,
    getDateCondition,
    safeDashboardQuery,
    KPI_SQL,
    buildKpiMetrics,
    UNSUPPORTED_METRIC_REASONS
} = require('../utils/dashboardKpiUtils');

describe('numeric helpers', () => {
    it('parses a count returned as a string', () => {
        expect(parseCount('12')).toBe(12);
    });

    it('falls back to 0 for a count that is not a number', () => {
        expect(parseCount(null)).toBe(0);
        expect(parseCount('abc')).toBe(0);
    });

    it('uses the fallback for a null number', () => {
        expect(safeNumber(null, 5)).toBe(5);
        expect(safeNumber('7')).toBe(7);
        expect(safeNumber(undefined)).toBe(0);
    });

    it('rounds to the requested number of decimals', () => {
        expect(round(10.005, 2)).toBe(10.01);
        expect(round(33.333, 1)).toBe(33.3);
    });

    it('returns 0 for a percentage with no denominator', () => {
        expect(percentage(5, 0)).toBe(0);
    });

    it('builds a date condition per range', () => {
        expect(getDateCondition('payment_date', 'today')).toBe('payment_date = CURRENT_DATE');
        expect(getDateCondition('payment_date', 'week')).toContain("DATE_TRUNC('week'");
        expect(getDateCondition('payment_date', 'month')).toContain("DATE_TRUNC('month'");
        expect(getDateCondition('payment_date', 'quarter')).toContain("DATE_TRUNC('quarter'");
        expect(getDateCondition('payment_date', 'nonsense')).toBe('payment_date = CURRENT_DATE');
    });
});

describe('safeDashboardQuery', () => {
    it('returns the first row of a successful query', async () => {
        const queryFn = jest.fn().mockResolvedValue({ rows: [{ count: '3' }] });
        await expect(safeDashboardQuery(queryFn, 'x', 'SELECT 1')).resolves.toEqual({ count: '3' });
    });

    it('returns the fallback when the query fails', async () => {
        const queryFn = jest.fn().mockRejectedValue(new Error('boom'));
        await expect(safeDashboardQuery(queryFn, 'x', 'SELECT 1', { count: '0' }))
            .resolves.toEqual({ count: '0' });
    });

    it('returns the fallback when the query returns no rows', async () => {
        const queryFn = jest.fn().mockResolvedValue({ rows: [] });
        await expect(safeDashboardQuery(queryFn, 'x', 'SELECT 1', { count: '0' }))
            .resolves.toEqual({ count: '0' });
    });
});

describe('KPI_SQL', () => {
    it('applies the requested range to every ranged query', () => {
        expect(KPI_SQL.payments('week')).toContain("DATE_TRUNC('week'");
        expect(KPI_SQL.enrollments('month')).toContain("DATE_TRUNC('month'");
        expect(KPI_SQL.cashup('quarter')).toContain("DATE_TRUNC('quarter'");
        expect(KPI_SQL.schedules('today')).toContain('session_date = CURRENT_DATE');
    });

    it('counts vehicle usage across the tables that record a vehicle', () => {
        const sql = KPI_SQL.vehicleUsage('today');
        expect(sql).toContain('lesson_details');
        expect(sql).toContain('daily_vehicle_logs');
        expect(sql).toContain('test_bookings');
    });
});

describe('buildKpiMetrics', () => {
    /**
     * A period in which nothing at all was recorded - the state the system is
     * actually in for the current date ranges.
     */
    const emptyPeriod = () => buildKpiMetrics({
        range: 'today',
        payments: { revenue: '0', payment_count: '0', receipt_count: '0', average_transaction: null },
        enrollments: {
            enrollment_count: '0',
            package_count: '0',
            total_amount: '0',
            amount_paid: '0',
            outstanding_count: '0',
            outstanding_balance: '0'
        },
        cashup: { cashup_count: '0', reconciled_count: '0', accurate_count: '0', total_variance: '0' },
        vehicleLogs: { log_count: '0', completed_logs: '0', used_vehicles: '0' },
        vehicles: { total_vehicles: '5', active_vehicles: '5' },
        vehicleUsage: { usage_records: '0', used_vehicles: '0' },
        schedules: { schedule_count: '0', valid_schedules: '0', advanced_bookings: '0', schedule_changes: '0' },
        notifications: { notification_count: '0', sent_count: '0', failed_count: '0' },
        testBookings: { test_count: '0', approved_count: '0', passed_count: '0' }
    });

    it('does not report a rate as 100% when there are no records', () => {
        const metrics = emptyPeriod();

        expect(metrics.cashReconciliationAccuracy).toBeNull();
        expect(metrics.paymentCollectionRate).toBeNull();
        expect(metrics.odometerCompletionRate).toBeNull();
        expect(metrics.scheduleAccuracyRate).toBeNull();
        expect(metrics.notificationDeliveryRate).toBeNull();
        expect(metrics.receiptIssuanceRate).toBeNull();
        expect(metrics.bankingCompletionRate).toBeNull();
        expect(metrics.packageConversionRate).toBeNull();
        expect(metrics.advancedBookingRate).toBeNull();
        expect(metrics.testPassRate).toBeNull();
    });

    it('does not report a rate as 0% when there are no records', () => {
        const metrics = emptyPeriod();

        // A rate is either calculated or null. Reporting 0% for "no records"
        // is as misleading as reporting 100%.
        const rateMetrics = [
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
            'testPassRate',
            'dataAccuracy'
        ];

        rateMetrics.forEach((metric) => {
            expect(metrics[metric]).toBeNull();
        });
    });

    it('still reports a count of zero when the source has no exceptions', () => {
        const metrics = emptyPeriod();

        // Zero outstanding balances is a fact, not a missing measurement.
        expect(metrics.outstandingBalance).toBe(0);
        expect(metrics.outstandingCount).toBe(0);
        expect(metrics.scheduleChangeFrequency).toBe(0);
        expect(metrics.pendingTestApprovals).toBe(0);
    });

    it('explains every metric that is not tracked', () => {
        const metrics = emptyPeriod();

        expect(metrics.notTracked.cashReconciliationAccuracy).toBeTruthy();
        expect(metrics.notTracked.vehicleUtilizationRate).toBeTruthy();
        expect(metrics.notTracked.dataAccuracy).toBeTruthy();
    });

    it('never reports an invented target or operational performance figure', () => {
        const metrics = emptyPeriod();

        expect(metrics.dailyRevenueTarget).toBeNull();
        expect(metrics.avgResponseTime).toBeNull();
        expect(metrics.idleTimeReduction).toBeNull();
        expect(metrics.maintenanceOnTime).toBeNull();
        expect(metrics.studentSatisfaction).toBeNull();
        expect(metrics.complaintResolutionTime).toBeNull();
    });

    it('gives a reason for each metric the system cannot measure', () => {
        const metrics = emptyPeriod();

        Object.keys(UNSUPPORTED_METRIC_REASONS).forEach((metric) => {
            expect(metrics.notTracked[metric]).toBe(UNSUPPORTED_METRIC_REASONS[metric]);
        });
    });

    it('calculates a rate when there is data to calculate it from', () => {
        const metrics = buildKpiMetrics({
            range: 'week',
            payments: { revenue: '1000', payment_count: '10', receipt_count: '9', average_transaction: '100' },
            enrollments: {
                enrollment_count: '4',
                package_count: '1',
                total_amount: '5000',
                amount_paid: '2500',
                outstanding_count: '2',
                outstanding_balance: '2500'
            },
            cashup: { cashup_count: '4', reconciled_count: '3', accurate_count: '3', total_variance: '0' },
            vehicleLogs: { log_count: '8', completed_logs: '6', used_vehicles: '2' },
            vehicles: { total_vehicles: '5', active_vehicles: '4' },
            vehicleUsage: { usage_records: '5', used_vehicles: '2' },
            schedules: { schedule_count: '10', valid_schedules: '9', advanced_bookings: '4', schedule_changes: '1' },
            notifications: { notification_count: '6', sent_count: '5', failed_count: '1' },
            testBookings: { test_count: '4', approved_count: '2', passed_count: '3' }
        });

        expect(metrics.cashReconciliationAccuracy).toBe(75);
        expect(metrics.bankingCompletionRate).toBe(75);
        expect(metrics.paymentCollectionRate).toBe(50);
        expect(metrics.odometerCompletionRate).toBe(75);
        expect(metrics.scheduleAccuracyRate).toBe(90);
        expect(metrics.notificationDeliveryRate).toBe(83.3);
        expect(metrics.receiptIssuanceRate).toBe(90);
        expect(metrics.packageConversionRate).toBe(25);
        expect(metrics.advancedBookingRate).toBe(40);
        expect(metrics.testPassRate).toBe(75);
        expect(metrics.dailyRevenue).toBe(1000);
        expect(metrics.outstandingBalance).toBe(2500);
        expect(metrics.outstandingCount).toBe(2);
        expect(metrics.avgTransactionValue).toBe(100);
        expect(metrics.scheduleChangeFrequency).toBe(1);
        expect(metrics.missingOdometerEntries).toBe(2);
        expect(metrics.pendingTestApprovals).toBe(2);
    });

    it('calculates vehicle utilisation from real usage against the active fleet', () => {
        const metrics = buildKpiMetrics({
            vehicleUsage: { usage_records: '5', used_vehicles: '2' },
            vehicles: { total_vehicles: '5', active_vehicles: '4' }
        });

        // 2 vehicles used out of 4 active vehicles.
        expect(metrics.vehicleUtilizationRate).toBe(50);
    });

    it('does not report vehicle utilisation when no vehicle was used', () => {
        const metrics = buildKpiMetrics({
            vehicleUsage: { usage_records: '0', used_vehicles: '0' },
            vehicles: { total_vehicles: '5', active_vehicles: '4' }
        });

        expect(metrics.vehicleUtilizationRate).toBeNull();
        expect(metrics.notTracked.vehicleUtilizationRate).toBeTruthy();
    });

    it('does not report vehicle utilisation when there is no active fleet to measure against', () => {
        const metrics = buildKpiMetrics({
            vehicleUsage: { usage_records: '5', used_vehicles: '2' },
            vehicles: { total_vehicles: '5', active_vehicles: '0' }
        });

        expect(metrics.vehicleUtilizationRate).toBeNull();
    });

    it('separates cash reconciliation accuracy from banking completion', () => {
        // Reconciled but with a variance: banking is complete, accuracy is not.
        const metrics = buildKpiMetrics({
            cashup: { cashup_count: '4', reconciled_count: '4', accurate_count: '1', total_variance: '150' }
        });

        expect(metrics.bankingCompletionRate).toBe(100);
        expect(metrics.cashReconciliationAccuracy).toBe(25);
        expect(metrics.cashReconciliationAccuracy).not.toBe(metrics.bankingCompletionRate);
    });

    it('averages only the accuracy rates that could be measured', () => {
        const metrics = buildKpiMetrics({
            cashup: { cashup_count: '4', reconciled_count: '4', accurate_count: '4', total_variance: '0' },
            vehicleLogs: { log_count: '0', completed_logs: '0', used_vehicles: '0' },
            payments: { revenue: '0', payment_count: '0', receipt_count: '0', average_transaction: null }
        });

        // Only the cash reconciliation rate is measurable, so it is the whole
        // average - an unmeasured rate must not dilute it.
        expect(metrics.dataAccuracy).toBe(100);
    });

    it('does not report data accuracy when nothing could be measured', () => {
        const metrics = emptyPeriod();

        expect(metrics.dataAccuracy).toBeNull();
    });

    it('raises an alert for outstanding balances, failed notifications and open vehicle logs', () => {
        const metrics = buildKpiMetrics({
            enrollments: { outstanding_count: '3', outstanding_balance: '100' },
            notifications: { notification_count: '5', sent_count: '4', failed_count: '1' },
            vehicleLogs: { log_count: '10', completed_logs: '7', used_vehicles: '2' }
        });

        const titles = metrics.alerts.map((alert) => alert.title);
        expect(titles).toContain('Outstanding balances');
        expect(titles).toContain('Failed notifications');
        expect(titles).toContain('Open vehicle logs');
    });

    it('raises no alerts for a period with no exceptions', () => {
        const metrics = emptyPeriod();

        expect(metrics.alerts).toEqual([]);
    });

    it('treats a failed query as no data rather than as a perfect score', () => {
        // A failed query returns an empty object - no keys at all.
        const metrics = buildKpiMetrics({
            payments: {},
            enrollments: {},
            cashup: {},
            vehicleLogs: {},
            vehicles: {},
            vehicleUsage: {},
            schedules: {},
            notifications: {},
            testBookings: {}
        });

        expect(metrics.cashReconciliationAccuracy).toBeNull();
        expect(metrics.receiptIssuanceRate).toBeNull();
        expect(metrics.outstandingBalance).toBeNull();
        expect(metrics.dailyRevenue).toBeNull();
    });
});
