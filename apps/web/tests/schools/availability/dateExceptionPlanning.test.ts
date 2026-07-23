import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildExtraAvailabilityDateExceptions,
    getExtraAvailabilityOverlapSummary,
    getOverlappingDateExceptions,
    removeDateExceptionsByUuid,
    toGroupedVacationDateExceptionSummary,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/moj-grafik/components/date-exceptions/dateExceptionPlanning';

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

    it('groups adjacent full-day vacation exceptions into one summary', () => {
        const summaries = toGroupedVacationDateExceptionSummary([
            {
                uuid: 'first-day',
                date: '2026-06-24',
                from: '00:00',
                to: '23:59',
                isAvailable: false,
                note: 'Urlop',
            },
            {
                uuid: 'second-day',
                date: '2026-06-25',
                from: '00:00',
                to: '23:59',
                isAvailable: false,
                note: 'Urlop',
            },
            {
                uuid: 'third-day',
                date: '2026-06-26',
                from: '00:00',
                to: '23:59',
                isAvailable: false,
                note: 'Urlop',
            },
        ]);

        assert.deepEqual(summaries, [
            {
                uuid: 'first-day',
                uuids: ['first-day', 'second-day', 'third-day'],
                date: '2026-06-24',
                dateTo: '2026-06-26',
                from: '00:00',
                to: '23:59',
                note: 'Urlop',
                daysCount: 3,
            },
        ]);
    });

    it('finds overlapping date exceptions by date, type and time range', () => {
        const overlaps = getOverlappingDateExceptions({
            exceptions: [
                {
                    uuid: 'morning-extra',
                    date: '2026-06-24',
                    from: '08:00',
                    to: '10:00',
                    isAvailable: true,
                    note: 'Poranek',
                },
                {
                    uuid: 'afternoon-extra',
                    date: '2026-06-24',
                    from: '13:00',
                    to: '15:00',
                    isAvailable: true,
                    note: 'Popołudnie',
                },
                {
                    uuid: 'vacation',
                    date: '2026-06-24',
                    from: '00:00',
                    to: '23:59',
                    isAvailable: false,
                    note: 'Urlop',
                },
            ],
            date: '2026-06-24',
            from: '09:30',
            to: '12:00',
            isAvailable: true,
        });

        assert.deepEqual(overlaps, [
            {
                uuid: 'morning-extra',
                date: '2026-06-24',
                from: '08:00',
                to: '10:00',
                isAvailable: true,
                note: 'Poranek',
            },
        ]);
    });

    it('removes date exceptions by uuid and keeps unsaved rows', () => {
        const exceptions = removeDateExceptionsByUuid(
            [
                {
                    uuid: 'first-extra',
                    date: '2026-06-24',
                    from: '08:00',
                    to: '10:00',
                    isAvailable: true,
                    note: 'Poranek',
                },
                {
                    uuid: 'vacation',
                    date: '2026-06-25',
                    from: '00:00',
                    to: '23:59',
                    isAvailable: false,
                    note: 'Urlop',
                },
                {
                    date: '2026-06-26',
                    from: '12:00',
                    to: '14:00',
                    isAvailable: true,
                    note: 'Roboczy wpis',
                },
            ],
            ['first-extra'],
        );

        assert.deepEqual(exceptions, [
            {
                uuid: 'vacation',
                date: '2026-06-25',
                from: '00:00',
                to: '23:59',
                isAvailable: false,
                note: 'Urlop',
            },
            {
                date: '2026-06-26',
                from: '12:00',
                to: '14:00',
                isAvailable: true,
                note: 'Roboczy wpis',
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
