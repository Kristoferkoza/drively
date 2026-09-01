import { monthOf, shiftMonth } from './lessonMonths';

describe('monthOf', () => {
    it('spans the whole calendar month, which the endpoint accepts as one call', () => {
        const july = monthOf(new Date(2026, 6, 15));

        expect(july.dateFrom).toBe('2026-07-01');
        expect(july.dateTo).toBe('2026-07-31');
        expect(july.label).toBe('lipiec 2026');
    });

    it('gets the length of February from the calendar, not from a table', () => {
        expect(monthOf(new Date(2026, 1, 10)).dateTo).toBe('2026-02-28');
        expect(monthOf(new Date(2028, 1, 10)).dateTo).toBe('2028-02-29');
    });
});

describe('shiftMonth', () => {
    it('crosses the year boundary in both directions', () => {
        const january = monthOf(new Date(2026, 0, 20));

        expect(shiftMonth(january, -1).label).toBe('grudzień 2025');
        expect(shiftMonth(january, 12).label).toBe('styczeń 2027');
    });

    it('does not carry the day of the month into the next one', () => {
        // Shifting from the 31st with a naive setMonth lands in the month after
        // next whenever the neighbour is shorter.
        const january = monthOf(new Date(2026, 0, 31));

        expect(shiftMonth(january, 1).label).toBe('luty 2026');
    });
});
