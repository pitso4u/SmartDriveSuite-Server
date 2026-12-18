/**
 * A mocked `db` module for route tests.
 *
 * `middlewares/adminAuth.js` looks the admin session up in `active_sessions`
 * before every protected route runs, and then refreshes its `last_seen`. Those
 * two queries must not consume the values a route test queued up, so they are
 * answered here and every other query is delegated to `db.routeQuery`.
 *
 * Route tests therefore set their expectations on `db.routeQuery` and read
 * their calls from there:
 *
 *   db.routeQuery.mockResolvedValue({ rows: [...] });
 *   db.routeQuery.mock.calls[0][1];   // the bind parameters
 *
 * The admin session itself is controlled through `db.session`:
 *
 *   db.session.revoked();        // the session is gone
 *   db.session.offline();        // the session exists but is signed out
 *   db.session.active();         // the default: a live admin session
 */

/**
 * The session lookup in `adminAuth.js` is the only query that filters on
 * `device_type` as a bind parameter.
 */
const isSessionLookup = (sql) => /device_type\s*=\s*\$3/i.test(sql);

/**
 * The session refresh in `adminAuth.js`.
 */
const isSessionUpdate = (sql) => /UPDATE\s+active_sessions/i.test(sql);

/**
 * The row the session lookup returns when the session is live.
 */
const adminSessionRow = () => ({
    id: 1,
    username: 'admin',
    device_id: 'admin 1',
    device_type: 'admin',
    last_seen: new Date(),
    is_online: true
});

/**
 * Build the mocked `db` module.
 */
const createDbMock = () => {
    // The queue of values the route tests set up.
    const routeQuery = jest.fn();

    // How the admin session lookup should answer.
    const session = {
        rows: [adminSessionRow()],
        active() {
            this.rows = [adminSessionRow()];
            return this;
        },
        offline() {
            this.rows = [{ ...adminSessionRow(), is_online: false }];
            return this;
        },
        revoked() {
            this.rows = [];
            return this;
        }
    };

    const query = jest.fn((sql, params) => {
        if (isSessionLookup(sql)) {
            return Promise.resolve({ rows: session.rows });
        }

        if (isSessionUpdate(sql)) {
            return Promise.resolve({ rows: [] });
        }

        return routeQuery(sql, params);
    });

    // Expose the route-level mock on the exported module as well, so that a
    // test can write `db.routeQuery.mockResolvedValue(...)`.
    query.routeQuery = routeQuery;

    return {
        query,
        routeQuery,
        session,
        pool: { connect: jest.fn() },
        testDbConnection: jest.fn()
    };
};

module.exports = {
    createDbMock,
    adminSessionRow,
    isSessionLookup,
    isSessionUpdate
};
