/**
 * Test helper for the admin session token.
 *
 * The admin-facing routes are protected by `middlewares/adminAuth.js`, which
 * expects a signed bearer token bound to a row in `active_sessions`. Route
 * tests that used to run without authentication now need to present one.
 *
 * This helper issues a real token using the real signing code. Nothing about
 * the middleware is stubbed out, so the tests still exercise the production
 * access control.
 */

const ADMIN_USERNAME = 'admin';
const ADMIN_DEVICE_ID = 'admin 1';

// A fixed secret keeps the tokens deterministic across test runs.
process.env.ADMIN_SESSION_SECRET = 'test-admin-session-secret';

const { createAdminToken } = require('../middlewares/adminAuth');

/**
 * Build the `Authorization` header for an authenticated admin request.
 */
const adminHeaders = (overrides = {}) => {
    const { token } = createAdminToken(ADMIN_USERNAME, ADMIN_DEVICE_ID);

    return {
        Authorization: `Bearer ${token}`,
        ...overrides
    };
};

/**
 * A bearer token that was never signed by the server.
 */
const invalidTokenHeaders = () => ({
    Authorization: 'Bearer not-a-real-token'
});

/**
 * A correctly shaped token whose expiry has already passed.
 */
const expiredTokenHeaders = () => {
    const { sign } = require('../middlewares/adminAuth');
    const secret = process.env.ADMIN_SESSION_SECRET;
    const payload = {
        u: ADMIN_USERNAME,
        d: ADMIN_DEVICE_ID,
        iat: Date.now() - (13 * 60 * 60 * 1000) // 13 hours ago
    };

    return {
        Authorization: `Bearer ${sign(payload, secret)}`
    };
};

module.exports = {
    ADMIN_USERNAME,
    ADMIN_DEVICE_ID,
    adminHeaders,
    invalidTokenHeaders,
    expiredTokenHeaders
};
