import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createDateExceptionByPreset,
    createEmptyException,
    createExtraAvailabilityException,
    createFullDayLeaveException,
    createHourlyLeaveException,
    normalizeDateException,
    sortDateExceptions,
    type AvailabilityDateExceptionPresetKind,
    type EditableAvailabilityDateException,
} from '@/app/(dashboard)/szkoly/[uuid]/szkola/moj-grafik/components/date-exceptions/dateExceptionHelpers';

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

describe('exception factories by preset', () => {
    it('createEmptyException returns an empty unavailability entry', () => {
        assert.deepEqual(createEmptyException(), {
            date: '',
            from: '08:00',
            to: '16:00',
            isAvailable: false,
            note: '',
        });
    });

    it('createFullDayLeaveException returns a full-day leave', () => {
        assert.deepEqual(createFullDayLeaveException(), {
            date: '',
            from: '00:00',
            to: '23:59',
            isAvailable: false,
            note: 'Urlop',
        });
    });

    it('createHourlyLeaveException returns an hourly leave without a note', () => {
        assert.deepEqual(createHourlyLeaveException(), {
            date: '',
            from: '08:00',
            to: '16:00',
            isAvailable: false,
            note: '',
        });
    });

    it('createExtraAvailabilityException returns extra availability', () => {
        assert.deepEqual(createExtraAvailabilityException(), {
            date: '',
            from: '08:00',
            to: '16:00',
            isAvailable: true,
            note: '',
        });
    });
});

describe('createDateExceptionByPreset', () => {
    it('maps every known preset to the matching factory', () => {
        assert.deepEqual(
            createDateExceptionByPreset('empty'),
            createEmptyException(),
        );
        assert.deepEqual(
            createDateExceptionByPreset('full-day-leave'),
            createFullDayLeaveException(),
        );
        assert.deepEqual(
            createDateExceptionByPreset('hourly-leave'),
            createHourlyLeaveException(),
        );
        assert.deepEqual(
            createDateExceptionByPreset('extra-availability'),
            createExtraAvailabilityException(),
        );
    });

    it('defaults to an empty entry for an unrecognized preset', () => {
        const unknownPreset =
            'unknown' as unknown as AvailabilityDateExceptionPresetKind;

        assert.deepEqual(
            createDateExceptionByPreset(unknownPreset),
            createEmptyException(),
        );
    });
});
