import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { normalizeTimeRange } from '@/app/(dashboard)/szkoly/[slug]/calendar/lib/bookable-slot-generation-drafts';

describe('normalizeTimeRange', () => {
    it('turns a valid range into minutes', () => {
        assert.deepEqual(
            normalizeTimeRange({
                date: '2026-10-05',
                startTime: '08:30',
                endTime: '10:00',
            }),
            { date: '2026-10-05', startMinutes: 510, endMinutes: 600 },
        );
    });

    it('drops a range with no length or ending before it starts', () => {
        const base = { date: '2026-10-05', startTime: '10:00' };

        assert.equal(normalizeTimeRange({ ...base, endTime: '10:00' }), null);
        assert.equal(normalizeTimeRange({ ...base, endTime: '09:00' }), null);
    });

    it('drops an invalid date or time', () => {
        assert.equal(
            normalizeTimeRange({
                date: '2026-13-40',
                startTime: '08:00',
                endTime: '09:00',
            }),
            null,
        );
        assert.equal(
            normalizeTimeRange({
                date: '2026-10-05',
                startTime: 'rano',
                endTime: '09:00',
            }),
            null,
        );
    });
});
