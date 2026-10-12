import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createEmptyException,
    normalizeDateException,
    sortDateExceptions,
    type EditableAvailabilityDateException,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/moj-grafik/components/date-exceptions/date-exception-helpers';

describe('sortDateExceptions', () => {
    it('sorts by date ascending, and within a day by the "from" hour', () => {
        const rows: EditableAvailabilityDateException[] = [
            {
                uuid: 'b',
                date: '2026-06-25',
                from: '08:00',
                to: '10:00',
                isAvailable: true,
                note: '',
            },
            {
                uuid: 'a',
                date: '2026-06-24',
                from: '13:00',
                to: '15:00',
                isAvailable: true,
                note: '',
            },
            {
                uuid: 'c',
                date: '2026-06-24',
                from: '08:00',
                to: '10:00',
                isAvailable: true,
                note: '',
            },
        ];

        const sorted = sortDateExceptions(rows);

        assert.deepEqual(
            sorted.map((row) => row.uuid),
            ['c', 'a', 'b'],
        );
    });

    it('returns an empty array for an empty list', () => {
        assert.deepEqual(sortDateExceptions([]), []);
    });

    it('does not mutate the original array', () => {
        const rows: EditableAvailabilityDateException[] = [
            {
                date: '2026-06-25',
                from: '08:00',
                to: '10:00',
                isAvailable: true,
                note: '',
            },
            {
                date: '2026-06-24',
                from: '08:00',
                to: '10:00',
                isAvailable: true,
                note: '',
            },
        ];
        const originalDates = rows.map((row) => row.date);

        sortDateExceptions(rows);

        assert.deepEqual(
            rows.map((row) => row.date),
            originalDates,
        );
    });
});

describe('normalizeDateException', () => {
    it('formats the date to ISO form in the Europe/Warsaw time zone and keeps the remaining fields', () => {
        const normalized = normalizeDateException({
            uuid: 'exc-1',
            date: new Date('2026-07-15T00:00:00.000Z'),
            from: '08:00',
            to: '16:00',
            isAvailable: true,
            note: 'Dyżur',
        });

        assert.deepEqual(normalized, {
            uuid: 'exc-1',
            date: '2026-07-15',
            from: '08:00',
            to: '16:00',
            isAvailable: true,
            note: 'Dyżur',
        });
    });

    it('does not shift the date to the previous/next day in the winter time zone', () => {
        const normalized = normalizeDateException({
            date: new Date('2026-01-05T00:00:00.000Z'),
            from: '00:00',
            to: '23:59',
            isAvailable: false,
            note: '',
        });

        assert.equal(normalized.date, '2026-01-05');
    });
});

describe('createEmptyException', () => {
    it('returns a whole-day unavailability entry, which is the only kind the editor adds', () => {
        assert.deepEqual(createEmptyException(), {
            date: '',
            from: '00:00',
            to: '23:59',
            isAvailable: false,
            note: '',
        });
    });
});
