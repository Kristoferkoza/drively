import { type ProposedDay } from './api';
import {
    MAX_SLOTS_PER_COMMIT,
    selectAll,
    slotKey,
    toCommitPayload,
    toggle,
    validateSelection,
} from './selection';

const day = (
    date: string,
    starts: string[],
    diagnostics: ProposedDay['diagnostics'] = { message: '', warnings: [] },
): ProposedDay => ({
    date,
    slots: starts.map((startTime) => ({
        startTime,
        endTime: '10:30',
        durationMinutes: 90,
    })),
    diagnostics,
});

describe('selectAll', () => {
    it('starts with everything ticked, because deselecting is the fast path', () => {
        // The panel makes the instructor build a grid. On a phone that is
        // backwards: the backend already knows what fits, so the work left is
        // "not that one".
        const selected = selectAll([
            day('2026-08-03', ['09:00', '11:00']),
            day('2026-08-04', ['08:00']),
        ]);

        expect(selected.size).toBe(3);
        expect(selected.has(slotKey('2026-08-03', '11:00'))).toBe(true);
    });

    it('ignores days that proposed nothing', () => {
        expect(selectAll([day('2026-08-03', [])]).size).toBe(0);
    });
});

describe('toggle', () => {
    it('removes a ticked slot and puts back an untitled one', () => {
        const key = slotKey('2026-08-03', '09:00');
        const on = new Set([key]);

        expect(toggle(on, key).has(key)).toBe(false);
        expect(toggle(new Set(), key).has(key)).toBe(true);
    });

    it('does not mutate the set it was given', () => {
        // The screen holds this in state; mutating in place would skip a render
        // and leave the chip showing the previous answer.
        const key = slotKey('2026-08-03', '09:00');
        const original = new Set([key]);
        toggle(original, key);

        expect(original.has(key)).toBe(true);
    });
});

describe('toCommitPayload', () => {
    it('sends only the ticked slots, with the day they belong to', () => {
        const days = [
            day('2026-08-03', ['09:00', '11:00']),
            day('2026-08-04', ['08:00']),
        ];
        const selected = new Set([
            slotKey('2026-08-03', '11:00'),
            slotKey('2026-08-04', '08:00'),
        ]);

        expect(toCommitPayload(days, selected)).toEqual([
            {
                date: '2026-08-03',
                startTime: '11:00',
                endTime: '10:30',
                durationMinutes: 90,
            },
            {
                date: '2026-08-04',
                startTime: '08:00',
                endTime: '10:30',
                durationMinutes: 90,
            },
        ]);
    });

    it('does not confuse the same hour on two different days', () => {
        // The key has to carry the date; keying on the time alone would publish
        // one day and silently drop the other.
        const days = [
            day('2026-08-03', ['09:00']),
            day('2026-08-04', ['09:00']),
        ];
        const selected = new Set([slotKey('2026-08-04', '09:00')]);

        expect(toCommitPayload(days, selected)).toHaveLength(1);
        expect(toCommitPayload(days, selected)[0]?.date).toBe('2026-08-04');
    });
});

describe('validateSelection', () => {
    it('refuses an empty selection, like the backend does', () => {
        expect(validateSelection(0)).toMatch(/co najmniej jeden/);
    });

    it('says how many to remove when the batch is over the cap', () => {
        // "Too many" without a number leaves the instructor counting chips.
        expect(validateSelection(MAX_SLOTS_PER_COMMIT + 5)).toMatch(
            /Odznacz 5/,
        );
    });

    it('accepts a selection at exactly the cap', () => {
        expect(validateSelection(MAX_SLOTS_PER_COMMIT)).toBeNull();
    });
});
