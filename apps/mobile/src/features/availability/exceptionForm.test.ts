import { type AvailabilityException } from './api';
import { splitByDate, toPayload, validateDraft } from './exceptionForm';

const draft = (
    overrides: Partial<Parameters<typeof validateDraft>[0]> = {},
) => ({
    date: '2026-08-03',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
    ...overrides,
});

const exception = (date: string, from = '08:00'): AvailabilityException => ({
    uuid: `${date}-${from}`,
    date,
    from,
    to: '16:00',
    isAvailable: false,
    note: '',
});

describe('validateDraft', () => {
    it('accepts a well-formed entry', () => {
        expect(validateDraft(draft())).toBeNull();
    });

    it('refuses an end at or before the start, like the backend does', () => {
        expect(validateDraft(draft({ from: '10:00', to: '10:00' }))).toMatch(
            /późniejsza/,
        );
        expect(validateDraft(draft({ from: '10:00', to: '09:00' }))).toMatch(
            /późniejsza/,
        );
    });

    it('rejects a time that only looks like one', () => {
        // '25:00' sorts fine as a string but is not an hour, and the server
        // would bounce it after a round trip and a throttled attempt.
        expect(validateDraft(draft({ from: '25:00' }))).toMatch(/GG:MM/);
        expect(validateDraft(draft({ to: '10:75' }))).toMatch(/GG:MM/);
    });

    it('rejects a date that is not a date', () => {
        expect(validateDraft(draft({ date: '3 sierpnia' }))).toMatch(
            /RRRR-MM-DD/,
        );
    });
});

describe('toPayload', () => {
    it('trims the note the instructor typed in a hurry', () => {
        expect(toPayload(draft({ note: '  dentysta  ' })).note).toBe(
            'dentysta',
        );
    });
});

describe('splitByDate', () => {
    it('keeps today on the upcoming side', () => {
        // A day off that starts this morning is still in force this afternoon.
        const groups = splitByDate([exception('2026-07-29')], '2026-07-29');

        expect(groups.upcoming).toHaveLength(1);
        expect(groups.past).toHaveLength(0);
    });

    it('orders what is coming forwards and what passed backwards', () => {
        const groups = splitByDate(
            [
                exception('2026-08-10'),
                exception('2026-08-01'),
                exception('2026-07-20'),
                exception('2026-07-01'),
            ],
            '2026-07-29',
        );

        expect(groups.upcoming.map((item) => item.date)).toEqual([
            '2026-08-01',
            '2026-08-10',
        ]);
        // Most recent first: an instructor looking back means "the last one".
        expect(groups.past.map((item) => item.date)).toEqual([
            '2026-07-20',
            '2026-07-01',
        ]);
    });

    it('orders same-day entries by their start time', () => {
        const groups = splitByDate(
            [
                exception('2026-08-01', '14:00'),
                exception('2026-08-01', '08:00'),
            ],
            '2026-07-29',
        );

        expect(groups.upcoming.map((item) => item.from)).toEqual([
            '08:00',
            '14:00',
        ]);
    });
});
