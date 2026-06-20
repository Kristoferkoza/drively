import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildExtraAvailabilityDateExceptions,
    getExtraAvailabilityOverlapSummary,
} from './dateExceptionPlanning';

describe('date exception planning', () => {
    it('builds one extra availability exception for every suggested range', () => {
        const exceptions = buildExtraAvailabilityDateExceptions({
            date: '2026-06-22',
            ranges: [
                { from: '08:00', to: '09:00' },
                { from: '12:00', to: '14:00' },
            ],
            note: 'Sobotni dyżur',
        });

        assert.deepEqual(exceptions, [
            {
                date: '2026-06-22',
                from: '08:00',
                to: '09:00',
                isAvailable: true,
                note: 'Sobotni dyżur',
            },
            {
                date: '2026-06-22',
                from: '12:00',
                to: '14:00',
                isAvailable: true,
                note: 'Sobotni dyżur',
            },
        ]);
    });

    it('splits extra availability around standard weekly ranges', () => {
        const summary = getExtraAvailabilityOverlapSummary({
            from: '08:00',
            to: '16:00',
            weeklyRanges: [{ from: '10:00', to: '13:00' }],
        });

        assert.equal(summary.hasOverlap, true);
        assert.equal(summary.originalHours, 8);
        assert.equal(summary.effectiveExtraHours, 5);
        assert.deepEqual(summary.suggestedRanges, [
            { from: '08:00', to: '10:00' },
            { from: '13:00', to: '16:00' },
        ]);
    });
});
