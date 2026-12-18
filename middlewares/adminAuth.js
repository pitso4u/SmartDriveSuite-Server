/**
 * Authentication and authorisation for the admin-facing API.
 *
 * ## Why this exists
 *
 * The repository already has `middlewares/auth.js` (JWT + role checks), but it
 * is not wired into any mounted route and it cannot be used as-is:
 *
 *  - `POST /api/auth/login` did not issue a token, and the admin app did not
 *    send an `Authorization` header. Adding `verifyToken` to the admin-facing
 *    routes would have locked the admin app out of its own API.
 *  - The `instructors` table has no `username`, `password`, `is_active` or
 *    `role` column, and `routes/instructorAuthRoutes.js` is not mounted, so
 *    there is no instructor identity to authenticate against.
 *  - `JWT_SECRET` is not configured, so the dormant middleware would fall
 *    back to a hardcoded placeholder secret.
 *
 * Rather than break the working clients or invent an access policy, this
 * module implements the access model the existing code already assumes:
 *
 *  - An administrator signs in with `POST /api/auth/login` and receives a
 *    signed bearer token.
 *  - The token is presented as `Authorization: Bearer <token>` on every
 *    admin-facing request.
 *  - The token is bound to the administrator's row in `active_sessions`, the
 *    system's existing record of who is signed in on which device. Signing
 *    out, or the inactivity timeout, revokes it.
 *
 * ## Secrets
 *
 * The signing key is `ADMIN_SESSION_SECRET`. If that is not configured the
 * module falls back to key material derived from `ADMIN_PASSWORD` so the
 * system still works out of the box, and logs a warning - because the
 * default admin password is itself well known.
 */

const crypto = require('crypto');
const { query } = require('../db');
const logger = require('../logger');

const ADMIN_DEVICE_TYPE = 'admin';

/**
 * How long a token stays valid.
 */
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours

/**
 * Idle window for an admin session before the background cleanup job marks it
 * offline (and therefore revokes the token). Learner and client sessions keep
 * the existing 45 second timeout.
 */
const ADMIN_IDLE_TIMEOUT_SECONDS = 30 * 60; // 30 minutes

/**
 * Resolve the key used to sign admin tokens.
 *
 * A dedicated `ADMIN_SESSION_SECRET` is preferred. Otherwise key material is
 * derived from the admin password with a domain separator, so that signing a
 * token is never possible with a value that is also used as a password.
 */
const resolveSecret = () => {
    if (process.env.ADMIN_SESSION_SECRET) {
        return process.env.ADMIN_SESSION_SECRET;
    }

    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (!process.env.ADMIN_SESSION_SECRET) {
        logger.warn('ADMIN_SESSION_SECRET is not set - falling back to key material derived from ADMIN_PASSWORD. '
            + 'Set ADMIN_SESSION_SECRET before deploying.');
    }

    return crypto.createHash('sha256')
        .update(`smartdrive-admin-session:${adminPassword}`)
        .digest('hex');
};

/**
 * Sign a payload and return the token in `payload.signature` form.
 */
const sign = (payload, secret) => {
    const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
    const signature = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');
    return `${encoded}.${signature}`;
};

/**
 * Verify a token and return its payload, or null when it is invalid or has
 * expired.
 */
const verify = (token, secret) => {
    if (!token || typeof token !== 'string') {
        return null;
    }

    const parts = token.split('.');
    if (parts.length !== 2) {
        return null;
    }

    const [encoded, signature] = parts;

    const expected = crypto.createHmac('sha256', secret).update(encoded).digest('base64url');

    const providedBuffer = Buffer.from(signature);
    const expectedBuffer = Buffer.from(expected);

    if (providedBuffer.length !== expectedBuffer.length
        || !crypto.timingSafeEqual(providedBuffer, expectedBuffer)) {
        return null;
    }

    let payload;
    try {
        payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8'));
    } catch (error) {
        return null;
    }

    if (!payload || typeof payload.iat !== 'number') {
        return null;
    }

    if (Date.now() - payload.iat > TOKEN_TTL_MS) {
        logger.warn('Rejected an expired admin token');
        return null;
    }

    return payload;
};

/**
 * Extract the bearer token from the request.
 */
const extractToken = (req) => {
    const authHeader = req.headers?.authorization;

    if (!authHeader || typeof authHeader !== 'string') {
        return null;
    }

    const parts = authHeader.trim().split(/\s+/);

    if (parts.length !== 2 || parts[0].toLowerCase() !== 'bearer') {
        return null;
    }

    return parts[1] || null;
};

/**
 * Look up the admin session a token is bound to.
 *
 * A token is only accepted while its session row exists, is an admin session
 * and is still online. Signing out sets `is_online = false`, and the
 * background cleanup job in `server.js` does the same once the session has
 * been idle for too long - so both revoke the token.
 */
const findAdminSession = async (username, deviceId) => {
    if (!username || !deviceId) {
        return null;
    }

    try {
        const result = await query(
            `SELECT id, username, device_id, device_type, last_seen, is_online
             FROM active_sessions
             WHERE username = $1 AND device_id = $2 AND device_type = $3
             LIMIT 1`,
            [username, deviceId, ADMIN_DEVICE_TYPE]
        );

        if (result.rows.length === 0) {
            return null;
        }

        const session = result.rows[0];

        if (!session.is_online) {
            logger.warn(`Rejected an admin token for a session that is offline: ${username} on ${deviceId}`);
            return null;
        }

        return session;
    } catch (error) {
        logger.error('Error looking up admin session:', error.message);
        return null;
    }
};

/**
 * Keep the session alive so that an administrator who is working does not get
 * signed out by the inactivity timeout.
 */
const touchAdminSession = async (username, deviceId) => {
    try {
        await query(
            `UPDATE active_sessions
             SET last_seen = CURRENT_TIMESTAMP,
                 is_online = true,
                 updated_at = CURRENT_TIMESTAMP
             WHERE username = $1 AND device_id = $2`,
            [username, deviceId]
        );
    } catch (error) {
        logger.error('Error refreshing admin session:', error.message);
    }
};

/**
 * Middleware that requires a valid admin session token.
 *
 * On success it attaches `req.admin = { username, deviceId, sessionId }` so
 * that handlers can audit who performed an action.
 */
const requireAdmin = async (req, res, next) => {
    const token = extractToken(req);

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Authentication required. Sign in to use this endpoint.'
        });
    }

    const payload = verify(token, resolveSecret());

    if (!payload) {
        return res.status(403).json({
            success: false,
            message: 'Your session is no longer valid. Please sign in again.'
        });
    }

    const session = await findAdminSession(payload.u, payload.d);

    if (!session) {
        return res.status(403).json({
            success: false,
            message: 'Your session has ended. Please sign in again.'
        });
    }

    await touchAdminSession(payload.u, payload.d);

    req.admin = {
        username: session.username,
        deviceId: session.device_id,
        sessionId: session.id
    };
    req.adminToken = token;

    return next();
};

/**
 * Issue a token for an administrator who has just signed in.
 */
const createAdminToken = (username, deviceId) => {
    const payload = {
        u: username,
        d: deviceId,
        iat: Date.now()
    };

    const token = sign(payload, resolveSecret());

    return {
        token,
        expiresAt: new Date(payload.iat + TOKEN_TTL_MS)
    };
};

module.exports = {
    ADMIN_DEVICE_TYPE,
    ADMIN_IDLE_TIMEOUT_SECONDS,
    TOKEN_TTL_MS,
    resolveSecret,
    sign,
    verify,
    extractToken,
    findAdminSession,
    touchAdminSession,
    requireAdmin,
    createAdminToken
};
