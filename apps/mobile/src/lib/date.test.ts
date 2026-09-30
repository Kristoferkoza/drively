// Smoke test that proves the jest-expo runner and the `@/` path alias work.
// Covers the pure date/duration formatters used across Teoria and the agenda.
import {
    dayHeading,
    formatDate,
    formatDateTime,
    formatDayHeader,
    formatDuration,
    isValidityExpired,
    shortDate,
} from '@/lib/date';

describe('isValidityExpired', () => {
    const today = new Date(2026, 0, 10); // 2026-01-10

    it('is false for a null date', () => {
        expect(isValidityExpired(null, today)).toBe(false);
    });

    it('is true strictly before today, false on/after today', () => {
        expect(isValidityExpired('2026-01-05', today)).toBe(true);
        expect(isValidityExpired('2026-01-10', today)).toBe(false); // equal
        expect(isValidityExpired('2026-02-01', today)).toBe(false);
    });
});

describe('formatDuration', () => {
    it('formats seconds as mm:ss', () => {
        expect(formatDuration(1499)).toBe('24:59');
        expect(formatDuration(0)).toBe('00:00');
    });

    it('clamps negative input to zero', () => {
        expect(formatDuration(-5)).toBe('00:00');
    });
});

describe('formatDate', () => {
    it('reformats an ISO date without timezone drift', () => {
        expect(formatDate('2026-01-15')).toBe('15.01.2026');
        expect(formatDate('2026-01-15T23:30:00Z')).toBe('15.01.2026');
    });

    it('returns empty string for a malformed value', () => {
        expect(formatDate('nonsense')).toBe('');
    });
});

describe('formatDateTime', () => {
    it('returns empty string for an invalid date', () => {
        expect(formatDateTime('not-a-date')).toBe('');
    });
});

describe('formatDayHeader', () => {
    it('prefixes the Polish weekday', () => {
        // 2026-01-15 is a Thursday.
        expect(formatDayHeader('2026-01-15')).toBe('czwartek, 15.01.2026');
    });
});

describe('dayHeading', () => {
    it('names today and tomorrow, and the weekday after them', () => {
        expect(dayHeading('2026-09-07', '2026-09-07', '2026-09-08')).toBe(
            'Dziś, 07.09.2026',
        );
        expect(dayHeading('2026-09-08', '2026-09-07', '2026-09-08')).toBe(
            'Jutro, 08.09.2026',
        );
        expect(dayHeading('2026-09-09', '2026-09-07', '2026-09-08')).toBe(
            'środa, 09.09.2026',
        );
    });
});

describe('shortDate', () => {
    it('drops the year', () => {
        expect(shortDate('2026-08-29')).toBe('29.08');
    });
});
