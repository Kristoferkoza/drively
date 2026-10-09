import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getGenerationDateRange } from '@/app/(dashboard)/szkoly/[slug]/calendar/components/bookable-slot-generation-dialog/bookable-slot-generation-dialog-utils';

// 2026-10-05 is a Monday and 2026-10-11 the Sunday of the same week.
const WEEK = ['2026-10-05', '2026-10-11'] as const;

describe('slot generation date range', () => {
    it('starts today inside the visible week', () => {
        assert.deepEqual(getGenerationDateRange(...WEEK, '2026-10-08'), {
            dateFrom: '2026-10-08',
            dateTo: '2026-10-11',
        });
    });

    it('keeps a visible week that is still ahead', () => {
        assert.deepEqual(getGenerationDateRange(...WEEK, '2026-10-01'), {
            dateFrom: '2026-10-05',
            dateTo: '2026-10-11',
        });
    });

    it('moves to the whole next week once the visible one is over', () => {
        assert.deepEqual(getGenerationDateRange(...WEEK, '2026-10-14'), {
            dateFrom: '2026-10-19',
            dateTo: '2026-10-25',
        });
    });
});
