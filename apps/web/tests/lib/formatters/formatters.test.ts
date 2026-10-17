import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_DATE_LABEL,
    formatDate,
    formatDateTime,
    formatDateTimeRange,
    formatIsoDate,
    formatMonthYear,
    formatTime,
    toDate,
} from '@/lib/formatters/date';
import {
    formatChartMoneyTick,
    formatCompactMoney,
    formatMoney,
} from '@/lib/formatters/money';
import {
    EMPTY_RATING_LABEL,
    calculatePercent,
    clampPercent,
    formatDuration,
    formatMinutesDuration,
    formatNumber,
    formatOwnStudents,
    formatPercent,
    formatPracticeHours,
    formatRating,
} from '@/lib/formatters/number';
import { pluralizePl } from '@/utils/pluralize-pl';

const normalizeSpaces = (value: string) => value.replace(/\s/g, ' ');

describe('date formatters', () => {
    it('formats dates and times in the Warsaw timezone', () => {
        const value = '2026-01-05T12:34:00.000Z';

        assert.equal(formatDate(value), '05.01.2026');
        assert.equal(formatTime(value), '13:34');
        assert.equal(formatDateTime(value), '05.01.2026, 13:34');
        assert.equal(formatIsoDate(value), '2026-01-05');
    });

    it('returns fallback labels for invalid dates', () => {
        assert.equal(toDate('not-a-date'), null);
        assert.equal(formatDate(null, { fallback: 'Brak daty' }), 'Brak daty');
        assert.equal(formatDate('not-a-date'), EMPTY_DATE_LABEL);
    });

    // Every written date comes from here, pinned to Warsaw: a format without a timezone
    // reads a lesson a day early west of it.
    it('offers exactly two written date formats, both pinned to Warsaw', () => {
        const value = '2026-01-05T23:34:00.000Z';

        assert.equal(formatDate(value), '06.01.2026');
        assert.equal(formatDate(value, { long: true }), '6 stycznia 2026');
        assert.equal(formatDateTime(value), '06.01.2026, 00:34');
    });

    it('names the date of a one-day range once', () => {
        assert.equal(
            formatDateTimeRange(
                '2026-08-14T06:00:00.000Z',
                '2026-08-14T07:30:00.000Z',
            ),
            '14.08.2026, 08:00–09:30',
        );
        assert.equal(
            formatDateTimeRange(
                '2026-08-14T21:30:00.000Z',
                '2026-08-14T22:30:00.000Z',
            ),
            '14.08.2026, 23:30 – 15.08.2026, 00:30',
        );
        assert.equal(
            formatDateTimeRange('2026-08-14T06:00:00.000Z', null),
            `14.08.2026, 08:00 – ${EMPTY_DATE_LABEL}`,
        );
    });

    it('writes an API month as the month name and year', () => {
        assert.equal(formatMonthYear('2026-05'), 'Maj 2026');
    });
});

describe('money formatter', () => {
    it('formats PLN amounts with and without decimals', () => {
        assert.equal(normalizeSpaces(formatMoney(1234.56)), '1235 zł');
        assert.equal(
            normalizeSpaces(formatMoney(1234.5, { withDecimals: true })),
            '1234,50 zł',
        );
    });

    it('formats compact money labels for charts', () => {
        assert.equal(normalizeSpaces(formatCompactMoney(12_000)), '12 tys. zł');
        assert.equal(normalizeSpaces(formatChartMoneyTick(1234)), '1 tys. zł');
        assert.equal(formatChartMoneyTick('not-a-number'), '-');
    });
});

describe('number formatters', () => {
    it('calculates and clamps percentages', () => {
        assert.equal(calculatePercent(3, 4), 75);
        assert.equal(calculatePercent(1, 0), 0);
        // A chart whose every point is zero divides zero by zero; the bar stays empty, never NaN.
        assert.equal(calculatePercent(0, 0), 0);
        assert.equal(calculatePercent(5, 4), 100);
        assert.equal(clampPercent(-10), 0);
        assert.equal(clampPercent(120), 100);
        assert.equal(formatPercent(120), '100%');
    });

    it('formats ratings with fixed fraction digits and fallback', () => {
        assert.equal(formatRating(4.25), '4,3');
        assert.equal(formatRating(4.2, { fractionDigits: 2 }), '4,20');
        assert.equal(
            formatRating(0, { fallback: EMPTY_RATING_LABEL }),
            EMPTY_RATING_LABEL,
        );
    });

    it('formats durations from seconds', () => {
        assert.equal(formatDuration(undefined), 'Brak czasu');
        assert.equal(formatDuration(42), '42 s');
        assert.equal(formatDuration(120), '2 min');
        assert.equal(formatDuration(125), '2 min 5 s');
    });

    it('formats minutes as hours and minutes, dropping a zero part', () => {
        assert.equal(formatMinutesDuration(30), '30 min');
        assert.equal(formatMinutesDuration(120), '2 godz.');
        assert.equal(formatMinutesDuration(95), '1 godz. 35 min');
    });

    it('keeps the zero parts for a fixed print template', () => {
        assert.equal(
            formatMinutesDuration(30, { keepZeroParts: true }),
            '0 godz. 30 min',
        );
        assert.equal(
            formatMinutesDuration(120, { keepZeroParts: true }),
            '2 godz. 0 min',
        );
    });

    // Hours are spelled one way, with a comma and "godz.":
    // `toFixed` would print a decimal point Polish does not use.
    it('spells a count of hours one way, with a comma and "godz."', () => {
        assert.equal(formatPracticeHours(2), '2 godz.');
        assert.equal(formatPracticeHours(1.5), '1,5 godz.');
        assert.equal(formatPracticeHours(0.25), '0,25 godz.');
        assert.equal(formatNumber(1.5), '1,5');
    });

    it('labels a staff learner count as the person own learners', () => {
        assert.equal(formatOwnStudents(2), 'Twoi kursanci: 2');
        assert.equal(formatOwnStudents(1), 'Twoi kursanci: 1');
    });
});

describe('numeral inflection', () => {
    // `n < 5 ? 'few' : 'many'` is wrong from 22 on, where Polish returns to the few form;
    // ICU knows the rule, a ternary cannot.
    it('picks the few form for 22, where a "below five" rule fails', () => {
        const forms = { one: 'godzinę', few: 'godziny', many: 'godzin' };

        assert.equal(pluralizePl(1, forms), 'godzinę');
        assert.equal(pluralizePl(3, forms), 'godziny');
        assert.equal(pluralizePl(5, forms), 'godzin');
        assert.equal(pluralizePl(12, forms), 'godzin');
        assert.equal(pluralizePl(22, forms), 'godziny');
    });
});
