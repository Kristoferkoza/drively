import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    formatIsoDate,
    formatWeekRangeLabel,
    parseIsoDate,
    shiftWeekStart,
} from '@/app/(dashboard)/szkoly/[slug]/pracownicy/obciazenie/lib/week';

describe('staff workload week navigation', () => {
    it('parses and formats an ISO week start without a timezone shift', () => {
        const date = parseIsoDate('2026-07-13');

        assert.equal(date.getFullYear(), 2026);
        assert.equal(date.getMonth(), 6);
        assert.equal(date.getDate(), 13);
        assert.equal(formatIsoDate(date), '2026-07-13');
    });

    it('shifts the week start forward and backward by whole weeks', () => {
        assert.equal(shiftWeekStart('2026-07-13', 1), '2026-07-20');
        assert.equal(shiftWeekStart('2026-07-13', -1), '2026-07-06');
        assert.equal(shiftWeekStart('2026-07-13', 0), '2026-07-13');
    });

    it('shifts correctly across a month boundary', () => {
        assert.equal(shiftWeekStart('2026-07-27', 1), '2026-08-03');
    });

    it('formats the Monday-Sunday range shown in the page header', () => {
        assert.equal(
            formatWeekRangeLabel('2026-07-13', '2026-07-19'),
            '13 lip - 19 lip 2026',
        );
    });
});
