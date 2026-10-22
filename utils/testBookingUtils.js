/**
 * Shared helpers for test bookings.
 *
 * PostgreSQL `date` columns are returned by `pg` as JavaScript Date objects, which
 * serialise to an ISO timestamp in UTC. For a date-only column that shifts the value
 * by a day in non-UTC time zones (the app runs in Africa/Johannesburg, UTC+2), which
 * corrupts the value when a booking is edited and saved again.
 *
 * `pg` also returns `numeric` as a string. These helpers keep the two behaviours
 * explicit and testable instead of relying on implicit driver conversions.
 */

const DATE_ONLY_COLUMNS = ['test_date', 'approval_date', 'result_date'];
const TIME_ONLY_COLUMNS = ['test_time'];

const VALID_TEST_TYPES = ['Learners Test', 'Driving Test'];
const VALID_RESULTS = ['Pending', 'Pass', 'Fail'];
const DEFAULT_RESULT = 'Pending';

/**
 * Format a value that the driver may have returned as a Date object into a plain
 * `YYYY-MM-DD` string. Values that are already strings are passed through unchanged.
 *
 * ## Why the local calendar parts are used
 *
 * The `pg` driver parses a PostgreSQL `date` column with `postgres-date`, which
 * builds the value with `new Date(year, month, day)` - that is midnight *local*
 * time, not midnight UTC. In Africa/Johannesburg (UTC+2) the stored day
 * `2026-06-23` therefore arrives as `2026-06-22T22:00:00.000Z`, and reading
 * its UTC parts would report the day *before* the one that is stored.
 *
 * Reading the local parts instead returns the calendar day the database
 * actually holds, and is correct in every timezone: the local parts of a
 * local-midnight Date are the same calendar day the driver was given.
 *
 * The routes avoid relying on this at all by selecting the date columns as
 * plain strings with `to_char`; this helper is the safety net for any value
 * that still arrives as a Date.
 */
const formatDateOnly = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) {
            return null;
        }

        const year = value.getFullYear();
        const month = String(value.getMonth() + 1).padStart(2, '0');
        const day = String(value.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
    }

    if (typeof value === 'string') {
        // Already a plain date string (e.g. produced by to_char) - keep it, but trim
        // any time component that may have been appended.
        return value.slice(0, 10);
    }

    return null;
};

/**
 * Format a time-only value into a plain `HH:MM` string.
 *
 * As with the date columns, the local clock parts are the authoritative ones
 * for a value the driver built as local midnight.
 */
const formatTimeOnly = (value) => {
    if (value === null || value === undefined || value === '') {
        return null;
    }

    if (value instanceof Date) {
        if (Number.isNaN(value.getTime())) {
            return null;
        }

        const hours = String(value.getHours()).padStart(2, '0');
        const minutes = String(value.getMinutes()).padStart(2, '0');
        return `${hours}:${minutes}`;
    }

    if (typeof value === 'string') {
        return value.slice(0, 5);
    }

    return null;
};

/**
 * Normalise every date/time column of a booking row into plain strings so that the
 * values survive JSON serialisation without any timezone shifting.
 */
const formatBookingDates = (row) => {
    if (!row || typeof row !== 'object') {
        return row;
    }

    const formatted = { ...row };

    DATE_ONLY_COLUMNS.forEach((column) => {
        if (column in formatted) {
            formatted[column] = formatDateOnly(formatted[column]);
        }
    });

    TIME_ONLY_COLUMNS.forEach((column) => {
        if (column in formatted) {
            formatted[column] = formatTimeOnly(formatted[column]);
        }
    });

    return formatted;
};

/**
 * Format a list of booking rows.
 */
const formatBookingRows = (rows) => {
    if (!Array.isArray(rows)) {
        return [];
    }

    return rows.map(formatBookingDates);
};

/**
 * Convert an empty string / undefined to null. Used for optional foreign keys so
 * that an empty form field does not become an invalid '' value for an integer column.
 */
const cleanId = (value) => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }

    // Accept numeric strings from HTML form controls, but reject anything that is
    // not a valid integer so a bad value surfaces as a validation error rather
    // than as a confusing database error.
    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!/^\d+$/.test(trimmed)) {
            return null;
        }
        return parseInt(trimmed, 10);
    }

    if (typeof value === 'number' && !Number.isInteger(value)) {
        return null;
    }

    return value;
};

/**
 * Normalise a `date` field: empty becomes null, everything else is passed through
 * as a plain `YYYY-MM-DD` string.
 */
const cleanDate = (value) => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }

    if (typeof value === 'string') {
        const trimmed = value.trim();
        if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
            // Accept a full ISO timestamp but reduce it to its calendar date so a
            // date-only column is never given a time component.
            const isoDate = trimmed.slice(0, 10);
            return /^\d{4}-\d{2}-\d{2}$/.test(isoDate) ? isoDate : null;
        }
        return trimmed;
    }

    return formatDateOnly(value);
};

/**
 * Normalise a `time` field: empty becomes null, everything else becomes `HH:MM`.
 */
const cleanTime = (value) => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }

    if (typeof value === 'string') {
        const trimmed = value.trim();
        const match = /^(\d{1,2}):(\d{2})/.exec(trimmed);
        if (!match) {
            return null;
        }

        const hours = parseInt(match[1], 10);
        const minutes = parseInt(match[2], 10);
        if (hours > 23 || minutes > 59) {
            return null;
        }

        return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
    }

    return formatTimeOnly(value);
};

/**
 * Normalise a boolean-ish field so an absent value never becomes an accidental NULL.
 */
const cleanBoolean = (value) => {
    if (value === undefined || value === null || value === '') {
        return false;
    }

    if (typeof value === 'boolean') {
        return value;
    }

    if (typeof value === 'string') {
        return value.toLowerCase() === 'true' || value === '1';
    }

    return Boolean(value);
};

/**
 * Resolve the `result` value for a booking. Defaults to 'Pending' when omitted so
 * that a new booking is immediately actionable through the UI.
 */
const cleanResult = (value) => {
    if (value === undefined || value === null || value === '') {
        return DEFAULT_RESULT;
    }

    if (!VALID_RESULTS.includes(value)) {
        return null;
    }

    return value;
};

/**
 * Resolve the `test_type` value, or null when it is missing/invalid.
 */
const cleanTestType = (value) => {
    if (value === undefined || value === null || value === '') {
        return null;
    }

    return VALID_TEST_TYPES.includes(value) ? value : null;
};

/**
 * Normalise a numeric field. Returns null for values that are not usable numbers.
 */
const cleanNumber = (value) => {
    if (value === '' || value === null || value === undefined) {
        return null;
    }

    const numeric = Number(value);
    return Number.isFinite(numeric) ? numeric : null;
};

module.exports = {
    DATE_ONLY_COLUMNS,
    TIME_ONLY_COLUMNS,
    VALID_TEST_TYPES,
    VALID_RESULTS,
    DEFAULT_RESULT,
    formatDateOnly,
    formatTimeOnly,
    formatBookingDates,
    formatBookingRows,
    cleanId,
    cleanDate,
    cleanTime,
    cleanBoolean,
    cleanResult,
    cleanTestType,
    cleanNumber
};
