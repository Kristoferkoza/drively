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
    it('sortuje po dacie rosnąco, a w obrębie dnia po godzinie "from"', () => {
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

    it('zwraca pustą tablicę dla pustej listy', () => {
        assert.deepEqual(sortDateExceptions([]), []);
    });

    it('nie mutuje oryginalnej tablicy', () => {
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
    it('formatuje datę do postaci ISO w strefie Europe/Warsaw i zachowuje pozostałe pola', () => {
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

    it('nie przesuwa daty na poprzedni/następny dzień w zimowej strefie czasowej', () => {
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

describe('fabryki wyjątków wg presetu', () => {
    it('createEmptyException zwraca pusty wpis niedostępności', () => {
        assert.deepEqual(createEmptyException(), {
            date: '',
            from: '08:00',
            to: '16:00',
            isAvailable: false,
            note: '',
        });
    });

    it('createFullDayLeaveException zwraca całodniowy urlop', () => {
        assert.deepEqual(createFullDayLeaveException(), {
            date: '',
            from: '00:00',
            to: '23:59',
            isAvailable: false,
            note: 'Urlop',
        });
    });

    it('createHourlyLeaveException zwraca godzinowy urlop bez notatki', () => {
        assert.deepEqual(createHourlyLeaveException(), {
            date: '',
            from: '08:00',
            to: '16:00',
            isAvailable: false,
            note: '',
        });
    });

    it('createExtraAvailabilityException zwraca dodatkową dostępność', () => {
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
    it('mapuje każdy znany preset na odpowiadającą fabrykę', () => {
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

    it('domyślnie (nierozpoznany preset) zwraca pusty wpis', () => {
        const unknownPreset =
            'unknown' as unknown as AvailabilityDateExceptionPresetKind;

        assert.deepEqual(
            createDateExceptionByPreset(unknownPreset),
            createEmptyException(),
        );
    });
});
