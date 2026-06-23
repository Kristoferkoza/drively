import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    EMPTY_DATE_LABEL,
    formatDate,
    formatDateTime,
    formatIsoDate,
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
    formatPercent,
    formatRating,
} from '@/lib/formatters/number';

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
        assert.equal(formatDate('not-a-date'), EMPTY_DATE_LABEL);
        assert.equal(formatDate(null, { fallback: 'Brak daty' }), 'Brak daty');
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
        assert.equal(formatChartMoneyTick('not-a-number'), '—');
    });
});

describe('number formatters', () => {
    it('calculates and clamps percentages', () => {
        assert.equal(calculatePercent(3, 4), 75);
        assert.equal(calculatePercent(1, 0), 0);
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
});
