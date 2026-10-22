/**
 * Smoke-test the KPI endpoint against a running server.
 *
 * Usage:
 *   node test_kpi_api.js [range]
 *   PORT=3003 node test_kpi_api.js month
 *
 * The port is taken from the PORT environment variable so the script follows
 * the same configuration as the server (server.js uses PORT, default 3003).
 *
 * The KPI endpoint is admin-only, so the script signs in first. The
 * credentials come from ADMIN_USERNAME / ADMIN_PASSWORD (the same variables
 * the server uses), with the server's defaults as a fallback.
 */

const http = require('http');

const PORT = Number(process.env.PORT) || 3003;
const RANGE = process.argv[2] || 'today';
const HOST = process.env.HOST || 'localhost';
const USERNAME = process.env.ADMIN_USERNAME || 'admin';
const PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const request = (method, path, body, headers = {}) => new Promise((resolve, reject) => {
    const payload = body ? JSON.stringify(body) : null;

    const req = http.request({
        hostname: HOST,
        port: PORT,
        path,
        method,
        headers: {
            'Content-Type': 'application/json',
            ...(payload ? { 'Content-Length': Buffer.byteLength(payload) } : {}),
            ...headers
        }
    }, (res) => {
        let responseBody = '';
        res.on('data', (chunk) => {
            responseBody += chunk;
        });
        res.on('end', () => resolve({ status: res.statusCode, body: responseBody }));
    });

    req.on('error', reject);

    if (payload) {
        req.write(payload);
    }

    req.end();
});

/**
 * Sign in and return the session token.
 */
const login = async () => {
    const response = await request('POST', '/api/auth/login', {
        username: USERNAME,
        password: PASSWORD,
        deviceId: 'kpi-script'
    });

    let parsed;
    try {
        parsed = JSON.parse(response.body);
    } catch (error) {
        throw new Error(`Login did not return JSON (status ${response.status}): ${response.body}`);
    }

    if (!parsed.token) {
        throw new Error(`Login failed (status ${response.status}): ${parsed.message || response.body}`);
    }

    return parsed.token;
};

(async () => {
    let token;

    try {
        token = await login();
        console.log('Signed in as', USERNAME);
    } catch (error) {
        console.error(`Could not sign in: ${error.message}`);
        console.error(`Is the server running on port ${PORT}? Set PORT to use a different port.`);
        process.exit(1);
    }

    const requestUrl = `/api/dashboard/kpis?range=${encodeURIComponent(RANGE)}`;
    console.log(`Requesting KPIs from http://${HOST}:${PORT}${requestUrl}`);

    let response;

    try {
        response = await request('GET', requestUrl, null, { Authorization: `Bearer ${token}` });
    } catch (err) {
        console.error(`Error: ${err.message}`);
        console.error(`Is the server running on port ${PORT}? Set PORT to use a different port.`);
        process.exit(1);
    }

    console.log('Status:', response.status);

    if (response.status !== 200) {
        console.log('Response:', response.body);
        process.exit(1);
    }

    let parsed;
    try {
        parsed = JSON.parse(response.body);
    } catch (error) {
        console.log('Response was not valid JSON:', response.body);
        process.exit(1);
    }

    const data = parsed.data || {};

    // A metric that could not be measured is reported as null with a
    // reason, never as a fabricated number.
    const untracked = Object.keys(data.notTracked || {});
    console.log('Range:', data.range);
    console.log('Metrics not tracked:', untracked.length ? untracked.join(', ') : 'none');
    console.log('Alerts:', (data.alerts || []).length);

    const reportable = Object.keys(data).filter((key) => (
        key !== 'range'
        && key !== 'alerts'
        && key !== 'notTracked'
        && typeof data[key] === 'number'
    ));

    console.log('\nReported metrics:');
    reportable.forEach((key) => {
        console.log(`  ${key}: ${data[key]}`);
    });

    const hardcoded = ['dailyRevenueTarget', 'avgResponseTime', 'idleTimeReduction',
        'maintenanceOnTime', 'studentSatisfaction', 'complaintResolutionTime'];

    const leaked = hardcoded.filter((key) => typeof data[key] === 'number');
    if (leaked.length > 0) {
        console.error(`\nFAIL: these metrics have no data source but were reported as numbers: ${leaked.join(', ')}`);
        process.exit(1);
    }

    console.log('\nOK: no unsupported metric was reported as a number.');
})();
