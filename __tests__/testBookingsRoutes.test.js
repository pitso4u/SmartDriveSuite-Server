const express = require('express');
const request = require('supertest');

// Mock the database layer before the route is required so that no real
// connection is opened during the tests. The admin session lookup and the
// session refresh are answered by the mock itself, so route tests only ever
// see their own queries on `db.routeQuery`.
jest.mock('../db', () => require('../test-helpers/dbMock').createDbMock());

jest.mock('../logger', () => ({
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
}));

const db = require('../db');
const testBookingsRoutes = require('../routes/testBookingsRoutes');
const { adminHeaders } = require('../test-helpers/adminSession');

const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use('/api/test-bookings', testBookingsRoutes);
    return app;
};

/**
 * Build a booking row as the pg driver would return it: `date` columns as
 * Date objects, `numeric` columns as strings.
 */
const buildRow = (overrides = {}) => ({
    test_id: 3,
    enrollment_id: 9,
    learner_id: 64,
    test_type: 'Learners Test',
    test_date: new Date(2026, 5, 22),
    test_time: new Date(2026, 5, 22, 10, 0, 0),
    traffic_department: 'Test Department',
    vehicle_id: 1,
    instructor_id: 2,
    instructor_approved: false,
    approval_date: null,
    office_consultation_completed: false,
    test_hire_required: false,
    test_hire_cost: '0',
    attempt_number: 1,
    result: 'Pending',
    result_date: null,
    notes: null,
    created_at: new Date(2026, 5, 22, 21, 37, 29, 282),
    learner_name: 'Jane Doe',
    instructor_name: 'John Smith',
    registration_number: 'FCG 457 FS',
    ...overrides
});

beforeEach(() => {
    db.routeQuery.mockReset();
});

describe('GET /api/test-bookings', () => {
    it('returns test_date as a plain YYYY-MM-DD string', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow()] });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.data[0].test_date).toBe('2026-06-22');
        expect(typeof response.body.data[0].test_date).toBe('string');
    });

    it('selects the date columns as plain strings rather than letting the driver parse them', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow()] });

        await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        const sql = db.routeQuery.mock.calls[0][0];
        expect(sql).toMatch(/to_char\(tb\.test_date,\s*'YYYY-MM-DD'\)/i);
        expect(sql).toMatch(/to_char\(tb\.test_time,\s*'HH24:MI'\)/i);
    });

    it('returns test_time as a plain HH:MM string', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow()] });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].test_time).toBe('10:00');
    });

    it('does not shift a date that falls on a month boundary', async () => {
        db.routeQuery.mockResolvedValue({
            rows: [buildRow({ test_date: new Date(2026, 1, 28) })]
        });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].test_date).toBe('2026-02-28');
    });

    it('does not shift a date that falls on a year boundary', async () => {
        db.routeQuery.mockResolvedValue({
            rows: [buildRow({ test_date: new Date(2025, 11, 31) })]
        });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].test_date).toBe('2025-12-31');
    });

    it('keeps a leap day intact', async () => {
        db.routeQuery.mockResolvedValue({
            rows: [buildRow({ test_date: new Date(2028, 1, 29) })]
        });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].test_date).toBe('2028-02-29');
    });

    it('reports the day the driver built for a local-midnight date, not the day before', async () => {
        // The pg driver parses a `date` column as midnight *local* time. In
        // Africa/Johannesburg (UTC+2) that is 22:00 the previous day in UTC, so
        // reading the UTC parts would report the day before the one stored.
        db.routeQuery.mockResolvedValue({
            rows: [buildRow({ test_date: new Date(2026, 5, 23) })]
        });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].test_date).toBe('2026-06-23');
    });

    it('includes the joined learner, instructor and vehicle fields', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow()] });

        const response = await request(buildApp()).get('/api/test-bookings').set(adminHeaders());

        expect(response.body.data[0].learner_name).toBe('Jane Doe');
        expect(response.body.data[0].instructor_name).toBe('John Smith');
        expect(response.body.data[0].registration_number).toBe('FCG 457 FS');
    });
});

describe('GET /api/test-bookings/:id', () => {
    it('returns the date as a plain string for a single booking', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow()] });

        const response = await request(buildApp()).get('/api/test-bookings/3').set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.data.test_date).toBe('2026-06-22');
        expect(typeof response.body.data.test_date).toBe('string');
    });

    it('returns 404 for a booking that does not exist', async () => {
        db.routeQuery.mockResolvedValue({ rows: [] });

        const response = await request(buildApp()).get('/api/test-bookings/999').set(adminHeaders());

        expect(response.status).toBe(404);
    });
});

describe('POST /api/test-bookings', () => {
    it('creates a booking and defaults the result to Pending', async () => {
        // First call resolves the enrollment, second performs the insert.
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Pending' })] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23',
                test_time: '09:30'
            });

        expect(response.status).toBe(201);
        expect(response.body.data.result).toBe('Pending');

        const insertCall = db.routeQuery.mock.calls[1];
        const insertParams = insertCall[1];
        // result must be a real value, not undefined
        expect(insertParams[13]).toBe('Pending');
    });

    it('returns the created booking on the date that was stored', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2026, 9, 30) })] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-10-30'
            });

        expect(response.status).toBe(201);
        // The stored day must come back as the same day, not the day before.
        expect(response.body.data.test_date).toBe('2026-10-30');
    });

    it('returns the created booking on a plain string date, as the database sends it', async () => {
        // The insert selects the date with `to_char`, so the driver never
        // turns it into a Date and the calendar day cannot shift.
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: '2026-10-30' })] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-10-30'
            });

        expect(response.body.data.test_date).toBe('2026-10-30');
    });

    it('never passes undefined form values as SQL NULLs', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow()] });

        await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        const insertParams = db.routeQuery.mock.calls[1][1];
        insertParams.forEach((value, index) => {
            expect(value).not.toBeUndefined();
        });
    });

    it('converts a numeric string learner id to an integer', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow()] });

        await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        const insertParams = db.routeQuery.mock.calls[1][1];
        expect(insertParams[1]).toBe(64);
        expect(typeof insertParams[1]).toBe('number');
    });

    it('rejects a booking for a learner without an active enrollment', async () => {
        db.routeQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        expect(response.status).toBe(400);
        expect(response.body.message).toMatch(/active enrollment/i);
    });

    it('only considers Active enrollments when resolving the enrollment', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow()] });

        await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        const enrollmentSql = db.routeQuery.mock.calls[0][0];
        expect(enrollmentSql).toMatch(/status\s*=\s*'Active'/i);
    });

    it('rejects a missing learner', async () => {
        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        expect(response.status).toBe(400);
    });

    it('rejects an invalid test type', async () => {
        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Kilibe Test',
                test_date: '2026-06-23'
            });

        expect(response.status).toBe(400);
    });

    it('rejects a missing test date', async () => {
        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test'
            });

        expect(response.status).toBe(400);
    });

    it('preserves an explicitly supplied valid result', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] })
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Pass' })] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23',
                result: 'Pass'
            });

        expect(response.status).toBe(201);
        expect(db.routeQuery.mock.calls[1][1][13]).toBe('Pass');
    });

    it('rejects an invalid result rather than failing the database constraint', async () => {
        db.routeQuery.mockResolvedValueOnce({ rows: [{ enrollment_id: 9 }] });

        const response = await request(buildApp())
            .post('/api/test-bookings')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23',
                result: 'Exploded'
            });

        expect(response.status).toBe(400);
    });
});

describe('PUT /api/test-bookings/:id', () => {
    it('stores the submitted date unchanged', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow()] })
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2026, 5, 22) })] });

        const response = await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        expect(response.status).toBe(200);
        expect(db.routeQuery.mock.calls[1][1][3]).toBe('2026-06-23');
    });

    it('keeps a month boundary date unchanged when saved again', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2026, 1, 28) })] })
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2026, 1, 28) })] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-02-28'
            });

        expect(db.routeQuery.mock.calls[1][1][3]).toBe('2026-02-28');
    });

    it('keeps a year boundary date unchanged when saved again', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2025, 11, 31) })] })
            .mockResolvedValueOnce({ rows: [buildRow({ test_date: new Date(2025, 11, 31) })] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2025-12-31'
            });

        expect(db.routeQuery.mock.calls[1][1][3]).toBe('2025-12-31');
    });

    it('preserves an existing result when the client does not send one', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Pass' })] })
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Pass' })] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        expect(db.routeQuery.mock.calls[1][1][13]).toBe('Pass');
    });

    it('preserves an existing result even when the client sends an empty value', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Fail' })] })
            .mockResolvedValueOnce({ rows: [buildRow({ result: 'Fail' })] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23',
                result: ''
            });

        expect(db.routeQuery.mock.calls[1][1][13]).toBe('Fail');
    });

    it('keeps approval flags when the client does not send them', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow({ instructor_approved: true })] })
            .mockResolvedValueOnce({ rows: [buildRow({ instructor_approved: true })] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        const updateParams = db.routeQuery.mock.calls[1][1];
        expect(updateParams[8]).toBe(true);
    });

    it('returns 404 for a booking that does not exist', async () => {
        db.routeQuery.mockResolvedValueOnce({ rows: [] });

        const response = await request(buildApp())
            .put('/api/test-bookings/999')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        expect(response.status).toBe(404);
    });

    it('never passes undefined values as SQL NULLs', async () => {
        db.routeQuery
            .mockResolvedValueOnce({ rows: [buildRow()] })
            .mockResolvedValueOnce({ rows: [buildRow()] });

        await request(buildApp())
            .put('/api/test-bookings/3')
            .set(adminHeaders())
            .send({
                learner_id: '64',
                test_type: 'Learners Test',
                test_date: '2026-06-23'
            });

        db.routeQuery.mock.calls[1][1].forEach((value) => {
            expect(value).not.toBeUndefined();
        });
    });
});

describe('PATCH /api/test-bookings/:id/result', () => {
    it('sets a valid result', async () => {
        db.routeQuery.mockResolvedValue({ rows: [buildRow({ result: 'Pass' })] });

        const response = await request(buildApp())
            .patch('/api/test-bookings/3/result')
            .set(adminHeaders())
            .send({ result: 'Pass' });

        expect(response.status).toBe(200);
        expect(response.body.data.result).toBe('Pass');
    });

    it('rejects an invalid result with a 400 instead of a constraint failure', async () => {
        const response = await request(buildApp())
            .patch('/api/test-bookings/3/result')
            .set(adminHeaders())
            .send({ result: 'Exploded' });

        expect(response.status).toBe(400);
        expect(db.routeQuery).not.toHaveBeenCalled();
    });

    it('returns the result_date as a plain string', async () => {
        db.routeQuery.mockResolvedValue({
            rows: [buildRow({ result: 'Pass', result_date: new Date(2026, 5, 23) })]
        });

        const response = await request(buildApp())
            .patch('/api/test-bookings/3/result')
            .set(adminHeaders())
            .send({ result: 'Pass' });

        expect(response.body.data.result_date).toBe('2026-06-23');
    });
});
