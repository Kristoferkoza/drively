import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildExtraAvailabilityDateExceptions,
    getDateRange,
    getOverlappingDateExceptions,
    removeDateExceptionsByUuid,
    toGroupedVacationDateExceptionSummary,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/moj-grafik/components/date-exceptions/date-exception-planning';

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

    it('lists a range of up to 366 days and refuses a longer one', () => {
        assert.equal(getDateRange('2026-01-01', '2027-01-01').length, 366);
        assert.deepEqual(getDateRange('2026-01-01', '2027-01-02'), []);
        assert.deepEqual(getDateRange('2026-01-01', '9999-12-31'), []);
        assert.deepEqual(getDateRange('2026-01-02', '2026-01-01'), []);
        assert.deepEqual(getDateRange('2026-02-31', '2026-03-01'), []);
    });
});
