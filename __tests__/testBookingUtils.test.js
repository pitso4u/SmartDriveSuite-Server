const {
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
} = require('../utils/testBookingUtils');

describe('formatDateOnly', () => {
    // The pg driver parses a `date` column with `new Date(year, month, day)`,
    // which is midnight *local* time. These values are built the same way, so
    // the assertions hold in every timezone.
    const driverDate = (year, month, day) => new Date(year, month - 1, day);

    it('reads the calendar day from a driver Date object', () => {
        expect(formatDateOnly(driverDate(2026, 6, 22))).toBe('2026-06-22');
    });

    it('does not shift the date when the runtime is ahead of UTC', () => {
        // Africa/Johannesburg is UTC+2, so the driver hands back
        // 2026-06-21T22:00:00.000Z for the stored day 2026-06-22. Reading the
        // UTC parts would report the day before; the stored day must survive.
        const value = new Date(2026, 5, 22);
        expect(formatDateOnly(value)).not.toBe('2026-06-21');
        expect(formatDateOnly(value)).not.toBe('2026-06-23');
    });

    it('keeps a date around a month boundary intact', () => {
        expect(formatDateOnly(driverDate(2026, 2, 28))).toBe('2026-02-28');
        expect(formatDateOnly(driverDate(2026, 3, 1))).toBe('2026-03-01');
    });

    it('keeps a date around a year boundary intact', () => {
        expect(formatDateOnly(driverDate(2025, 12, 31))).toBe('2025-12-31');
        expect(formatDateOnly(driverDate(2026, 1, 1))).toBe('2026-01-01');
    });

    it('keeps a leap day intact', () => {
        expect(formatDateOnly(driverDate(2028, 2, 29))).toBe('2028-02-29');
    });

    it('passes through a plain YYYY-MM-DD string unchanged', () => {
        expect(formatDateOnly('2026-06-23')).toBe('2026-06-23');
    });

    it('truncates a full ISO timestamp to its calendar date', () => {
        expect(formatDateOnly('2026-06-22T22:00:00.000Z')).toBe('2026-06-22');
    });

    it('returns null for empty input', () => {
        expect(formatDateOnly('')).toBeNull();
        expect(formatDateOnly(null)).toBeNull();
        expect(formatDateOnly(undefined)).toBeNull();
    });

    it('returns null for an invalid Date', () => {
        expect(formatDateOnly(new Date('not-a-date'))).toBeNull();
    });
});

describe('formatTimeOnly', () => {
    it('formats a driver Date object as HH:MM', () => {
        // Built the way the driver builds it: local time.
        expect(formatTimeOnly(new Date(2026, 5, 22, 10, 0, 0))).toBe('10:00');
    });

    it('passes through a plain time string', () => {
        expect(formatTimeOnly('10:00:00')).toBe('10:00');
    });

    it('returns null for empty input', () => {
        expect(formatTimeOnly('')).toBeNull();
        expect(formatTimeOnly(null)).toBeNull();
        expect(formatTimeOnly(undefined)).toBeNull();
    });
});

describe('formatBookingDates', () => {
    it('formats every date-only column of a booking row', () => {
        const row = {
            test_id: 3,
            test_date: new Date(2026, 5, 22),
            approval_date: new Date(2026, 6, 1),
            result_date: null,
            test_time: new Date(2026, 5, 22, 10, 0, 0)
        };

        const formatted = formatBookingDates(row);

        expect(formatted.test_date).toBe('2026-06-22');
        expect(formatted.approval_date).toBe('2026-07-01');
        expect(formatted.result_date).toBeNull();
        expect(formatted.test_time).toBe('10:00');
    });

    it('does not mutate the original row', () => {
        const row = { test_date: new Date(2026, 5, 22) };
        formatBookingDates(row);
        expect(row.test_date).toBeInstanceOf(Date);
    });

    it('keeps unrelated fields untouched', () => {
        const row = { test_id: 7, learner_name: 'Jane Doe', result: 'Pending' };
        const formatted = formatBookingDates(row);
        expect(formatted).toEqual({ test_id: 7, learner_name: 'Jane Doe', result: 'Pending' });
    });
});

describe('formatBookingRows', () => {
    it('formats every row in a list', () => {
        const rows = [
            { test_id: 1, test_date: new Date(2026, 0, 31) },
            { test_id: 2, test_date: new Date(2026, 1, 1) }
        ];

        const formatted = formatBookingRows(rows);

        expect(formatted[0].test_date).toBe('2026-01-31');
        expect(formatted[1].test_date).toBe('2026-02-01');
    });

    it('returns an empty array for a non-array input', () => {
        expect(formatBookingRows(null)).toEqual([]);
        expect(formatBookingRows(undefined)).toEqual([]);
    });
});

describe('cleanId', () => {
    it('turns an empty string into null', () => {
        expect(cleanId('')).toBeNull();
    });

    it('turns undefined into null', () => {
        expect(cleanId(undefined)).toBeNull();
    });

    it('converts a numeric string to an integer', () => {
        expect(cleanId('64')).toBe(64);
        expect(cleanId(' 64 ')).toBe(64);
    });

    it('keeps a number as-is', () => {
        expect(cleanId(64)).toBe(64);
    });

    it('rejects a value that is not an integer id', () => {
        expect(cleanId('abc')).toBeNull();
        expect(cleanId('12abc')).toBeNull();
        expect(cleanId(1.5)).toBeNull();
    });
});

describe('cleanDate', () => {
    it('keeps a YYYY-MM-DD string unchanged', () => {
        expect(cleanDate('2026-06-23')).toBe('2026-06-23');
    });

    it('reduces an ISO timestamp to its calendar date without shifting it', () => {
        expect(cleanDate('2026-06-22T22:00:00.000Z')).toBe('2026-06-22');
    });

    it('keeps a month boundary date intact', () => {
        expect(cleanDate('2026-03-01')).toBe('2026-03-01');
        expect(cleanDate('2026-02-28')).toBe('2026-02-28');
    });

    it('keeps a year boundary date intact', () => {
        expect(cleanDate('2026-01-01')).toBe('2026-01-01');
        expect(cleanDate('2025-12-31')).toBe('2025-12-31');
    });

    it('turns an empty value into null', () => {
        expect(cleanDate('')).toBeNull();
        expect(cleanDate(null)).toBeNull();
        expect(cleanDate(undefined)).toBeNull();
    });

    it('rejects an unparseable value', () => {
        expect(cleanDate('not-a-date')).toBeNull();
    });

    it('round-trips a value produced by formatDateOnly', () => {
        expect(cleanDate(formatDateOnly(new Date(2026, 1, 28)))).toBe('2026-02-28');
    });
});

describe('cleanTime', () => {
    it('keeps an HH:MM value', () => {
        expect(cleanTime('09:30')).toBe('09:30');
    });

    it('reduces a full time string to HH:MM', () => {
        expect(cleanTime('09:30:00')).toBe('09:30');
    });

    it('turns an empty value into null', () => {
        expect(cleanTime('')).toBeNull();
        expect(cleanTime(undefined)).toBeNull();
    });

    it('rejects an invalid time', () => {
        expect(cleanTime('99:99')).toBeNull();
        expect(cleanTime('noon')).toBeNull();
    });
});

describe('cleanBoolean', () => {
    it('defaults an absent value to false rather than null', () => {
        expect(cleanBoolean(undefined)).toBe(false);
        expect(cleanBoolean(null)).toBe(false);
        expect(cleanBoolean('')).toBe(false);
    });

    it('keeps real booleans', () => {
        expect(cleanBoolean(true)).toBe(true);
        expect(cleanBoolean(false)).toBe(false);
    });

    it('parses string booleans', () => {
        expect(cleanBoolean('true')).toBe(true);
        expect(cleanBoolean('false')).toBe(false);
        expect(cleanBoolean('1')).toBe(true);
    });
});

describe('cleanResult', () => {
    it('defaults to Pending when the result is omitted', () => {
        expect(cleanResult(undefined)).toBe('Pending');
        expect(cleanResult(null)).toBe('Pending');
        expect(cleanResult('')).toBe('Pending');
    });

    it('preserves an explicitly valid result', () => {
        expect(cleanResult('Pass')).toBe('Pass');
        expect(cleanResult('Fail')).toBe('Fail');
        expect(cleanResult('Pending')).toBe('Pending');
    });

    it('rejects an invalid result', () => {
        expect(cleanResult('Exploded')).toBeNull();
    });
});

describe('cleanTestType', () => {
    it('preserves a valid test type', () => {
        expect(cleanTestType('Learners Test')).toBe('Learners Test');
        expect(cleanTestType('Driving Test')).toBe('Driving Test');
    });

    it('rejects an invalid or missing test type', () => {
        expect(cleanTestType('Kilibe')).toBeNull();
        expect(cleanTestType('')).toBeNull();
        expect(cleanTestType(undefined)).toBeNull();
    });
});

describe('cleanNumber', () => {
    it('parses numeric strings', () => {
        expect(cleanNumber('12.50')).toBe(12.5);
    });

    it('keeps real numbers', () => {
        expect(cleanNumber(7)).toBe(7);
    });

    it('turns an empty value into null', () => {
        expect(cleanNumber('')).toBeNull();
        expect(cleanNumber(undefined)).toBeNull();
    });

    it('rejects a value that is not a number', () => {
        expect(cleanNumber('abc')).toBeNull();
    });
});
