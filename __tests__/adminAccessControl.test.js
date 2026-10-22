const express = require('express');
const request = require('supertest');

// The mocked db answers the admin session lookup and the session refresh, and
// passes every other query through to `db.routeQuery`.
jest.mock('../db', () => require('../test-helpers/dbMock').createDbMock());

jest.mock('../logger', () => ({
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    debug: jest.fn()
}));

const db = require('../db');
const dashboardRoutes = require('../routes/dashboardRoutes');
const learnersRoutes = require('../routes/learnersRoutes');
const instructorsRoutes = require('../routes/instructorsRoutes');
const vehiclesRoutes = require('../routes/vehiclesRoutes');
const testBookingsRoutes = require('../routes/testBookingsRoutes');
const {
    adminHeaders,
    invalidTokenHeaders,
    expiredTokenHeaders
} = require('../test-helpers/adminSession');

const buildApp = () => {
    const app = express();
    app.use(express.json());
    app.use('/api/dashboard', dashboardRoutes);
    app.use('/api/learners', learnersRoutes);
    app.use('/api/instructors', instructorsRoutes);
    app.use('/api/vehicles', vehiclesRoutes);
    app.use('/api/test-bookings', testBookingsRoutes);
    return app;
};

/**
 * A learner row as the database would return it, including the plaintext
 * password and the profile photo.
 */
const learnerRow = (overrides = {}) => ({
    learner_id: 64,
    username: 'jane.doe',
    password: 'PlainTextSecret',
    profile_photo: Buffer.from('binary-image-data'),
    full_name: 'Jane Doe',
    email: 'jane@example.com',
    contact_number: '0820000000',
    id_number: '1234567890123',
    status: 'Active',
    ...overrides
});

beforeEach(() => {
    db.routeQuery.mockReset();
    db.routeQuery.mockResolvedValue({ rows: [] });
    db.session.active();
});

describe('admin access control', () => {
    const protectedRoutes = [
        { method: 'get', path: '/api/dashboard/kpis' },
        { method: 'get', path: '/api/dashboard/active-sessions' },
        { method: 'get', path: '/api/learners' },
        { method: 'post', path: '/api/learners' },
        { method: 'get', path: '/api/instructors' },
        { method: 'get', path: '/api/vehicles' },
        { method: 'get', path: '/api/test-bookings' },
        { method: 'post', path: '/api/test-bookings' }
    ];

    protectedRoutes.forEach(({ method, path }) => {
        it(`rejects an unauthenticated ${method.toUpperCase()} ${path} with a 401`, async () => {
            const response = await request(buildApp())[method](path);

            expect(response.status).toBe(401);
            expect(response.body.message).toMatch(/authentication required/i);
        });

        it(`rejects a forged token on ${method.toUpperCase()} ${path} with a 403`, async () => {
            const response = await request(buildApp())[method](path).set(invalidTokenHeaders());

            expect(response.status).toBe(403);
            expect(response.body.message).toMatch(/no longer valid/i);
        });

        it(`rejects an expired token on ${method.toUpperCase()} ${path} with a 403`, async () => {
            const response = await request(buildApp())[method](path).set(expiredTokenHeaders());

            expect(response.status).toBe(403);
        });

        it(`accepts a valid admin token on ${method.toUpperCase()} ${path}`, async () => {
            const response = await request(buildApp())[method](path).set(adminHeaders());

            expect(response.status).not.toBe(401);
            expect(response.status).not.toBe(403);
        });
    });

    it('rejects a token whose session has been signed out', async () => {
        db.session.revoked();

        const response = await request(buildApp())
            .get('/api/dashboard/kpis')
            .set(adminHeaders());

        expect(response.status).toBe(403);
        expect(response.body.message).toMatch(/session has ended/i);
    });

    it('rejects a token whose session has been marked offline', async () => {
        db.session.offline();

        const response = await request(buildApp())
            .get('/api/dashboard/kpis')
            .set(adminHeaders());

        expect(response.status).toBe(403);
    });
});

describe('the dashboard session list', () => {
    it('is not reachable without a session', async () => {
        const response = await request(buildApp()).get('/api/dashboard/active-sessions');

        expect(response.status).toBe(401);
    });

    it('is reachable with a session', async () => {
        db.routeQuery.mockResolvedValue({
            rows: [{
                username: 'admin',
                device_id: 'admin 1',
                device_type: 'admin',
                login_time: new Date(),
                last_seen: new Date(),
                is_online: true
            }]
        });

        const response = await request(buildApp())
            .get('/api/dashboard/active-sessions')
            .set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.totalActive).toBe(1);
    });
});

describe('the admin count endpoint', () => {
    it('is reachable without a session, because the login screen needs it', async () => {
        db.routeQuery.mockResolvedValue({ rows: [{ admin_count: '3' }] });

        const response = await request(buildApp()).get('/api/dashboard/active-admin-count');

        expect(response.status).toBe(200);
        expect(response.body).toEqual({ adminCount: 3 });
    });

    it('reveals nothing but the count', async () => {
        db.routeQuery.mockResolvedValue({ rows: [{ admin_count: '3' }] });

        const response = await request(buildApp()).get('/api/dashboard/active-admin-count');

        expect(Object.keys(response.body)).toEqual(['adminCount']);
        expect(JSON.stringify(response.body)).not.toMatch(/username|device/i);
    });
});

describe('learner responses', () => {
    it('does not include the password in the learner list', async () => {
        db.routeQuery.mockResolvedValue({ rows: [learnerRow()] });

        const response = await request(buildApp())
            .get('/api/learners')
            .set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.data[0]).not.toHaveProperty('password');
        expect(response.body.data[0]).not.toHaveProperty('profile_photo');
        expect(response.body.data[0].full_name).toBe('Jane Doe');
    });

    it('does not include the password for a single learner', async () => {
        db.routeQuery.mockResolvedValue({ rows: [learnerRow()] });

        const response = await request(buildApp())
            .get('/api/learners/64')
            .set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body).not.toHaveProperty('password');
        expect(response.body).not.toHaveProperty('profile_photo');
    });

    it('does not include the password for a learner fetched by username', async () => {
        db.routeQuery.mockResolvedValue({ rows: [learnerRow()] });

        const response = await request(buildApp())
            .get('/api/learners/username/jane.doe')
            .set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body).not.toHaveProperty('password');
    });

    it('returns the password only through the on-demand credentials endpoint', async () => {
        db.routeQuery.mockResolvedValue({ rows: [learnerRow()] });

        const response = await request(buildApp())
            .get('/api/learners/64/credentials')
            .set(adminHeaders());

        expect(response.status).toBe(200);
        expect(response.body.data.username).toBe('jane.doe');
        expect(response.body.data.password).toBe('PlainTextSecret');
        // The credentials endpoint returns exactly what the QR code needs and
        // nothing more - no profile photo, no unrelated profile data.
        expect(response.body.data).not.toHaveProperty('profile_photo');
        expect(response.body.data).not.toHaveProperty('email');
    });

    it('does not expose the credentials endpoint without a session', async () => {
        const response = await request(buildApp()).get('/api/learners/64/credentials');

        expect(response.status).toBe(401);
    });
});
