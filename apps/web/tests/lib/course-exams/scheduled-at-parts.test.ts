import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildScheduledAt,
    splitScheduledAtParts,
} from '@/lib/course-exams/scheduled-at-parts';

describe('splitScheduledAtParts', () => {
    it('returns empty parts for a missing date', () => {
        assert.deepEqual(splitScheduledAtParts(null), {
            scheduledDate: '',
            scheduledTime: '',
        });
    });

    it('splits in Europe/Warsaw time during CEST (UTC+2)', () => {
        // 22:30Z in summer is 00:30 the next day in Warsaw.
        assert.deepEqual(
            splitScheduledAtParts(new Date('2026-07-01T22:30:00Z')),
            { scheduledDate: '2026-07-02', scheduledTime: '00:30' },
        );
    });

    it('splits in Europe/Warsaw time during CET (UTC+1)', () => {
        // 23:30Z in winter is 00:30 the next day in Warsaw.
        assert.deepEqual(
            splitScheduledAtParts(new Date('2026-01-01T23:30:00Z')),
            { scheduledDate: '2026-01-02', scheduledTime: '00:30' },
        );
    });

    it('renders midnight as 00:00, not 24:00', () => {
        assert.deepEqual(
            splitScheduledAtParts(new Date('2026-07-01T22:00:00Z')),
            { scheduledDate: '2026-07-02', scheduledTime: '00:00' },
        );
    });

    it('round-trips through buildScheduledAt', () => {
        const date = new Date('2026-07-01T22:30:00Z');
        const { scheduledDate, scheduledTime } = splitScheduledAtParts(date);

        assert.equal(
            buildScheduledAt(scheduledDate, scheduledTime),
            '2026-07-02T00:30',
        );
    });
});
