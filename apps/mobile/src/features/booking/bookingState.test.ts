import { ApiError } from '@/lib/api/client';

import { type BookableSlot, type BookableSlots } from './api';
import {
    bookingErrorMessage,
    bookingPolicyNote,
    bookingWindow,
    firstBookableSlot,
    formatBookableHours,
    formatWindow,
    getBookingEmptyReason,
    shortDate,
} from './bookingState';

const slots = (overrides: Partial<BookableSlots> = {}): BookableSlots => ({
    durationMinutes: 90,
    durationPracticeUnits: 2,
    bookablePracticeUnits: 10,
    days: [],
    ...overrides,
});

const slot = (uuid: string, startTime: string): BookableSlot => ({
    bookableSlotUuid: uuid,
    startTime,
    endTime: '10:30',
    vehicleName: 'Toyota Yaris',
});

describe('bookingWindow', () => {
    it('starts today and runs thirty days, the widest the endpoint takes', () => {
        expect(bookingWindow(new Date(2026, 6, 29))).toEqual({
            dateFrom: '2026-07-29',
            dateTo: '2026-08-28',
        });
    });

    it('crosses a month and a year without arithmetic of its own', () => {
        expect(bookingWindow(new Date(2026, 11, 20)).dateTo).toBe('2027-01-19');
    });

    it('shifts a whole window without overlapping the previous one', () => {
        // An overlapping window would offer the same slot twice, which reads
        // as two openings where there is one.
        const first = bookingWindow(new Date(2026, 6, 29), 0);
        const second = bookingWindow(new Date(2026, 6, 29), 1);

        expect(first.dateTo).toBe('2026-08-28');
        expect(second.dateFrom).toBe('2026-08-29');
        expect(second.dateTo).toBe('2026-09-28');
    });
});

describe('shortDate', () => {
    it('drops the year the label has no room for', () => {
        expect(shortDate('2026-07-30')).toBe('30.07');
    });
});

describe('formatWindow', () => {
    it('labels the window without repeating the year twice', () => {
        expect(
            formatWindow({ dateFrom: '2026-07-30', dateTo: '2026-08-29' }),
        ).toBe('30.07 - 29.08');
    });
});

describe('firstBookableSlot', () => {
    it('names the opening the top of the list shows, not the earliest clock time', () => {
        // The header must state what the screen under it shows. Ranking the
        // days here would let it name a time the reader cannot find.
        expect(
            firstBookableSlot(
                slots({
                    days: [
                        { date: '2026-07-30', slots: [slot('a', '14:00')] },
                        { date: '2026-07-31', slots: [slot('b', '08:00')] },
                    ],
                }),
            ),
        ).toEqual({ date: '2026-07-30', startTime: '14:00' });
    });

    it('skips a day that came back with an empty slot list', () => {
        expect(
            firstBookableSlot(
                slots({
                    days: [
                        { date: '2026-07-30', slots: [] },
                        { date: '2026-07-31', slots: [slot('b', '08:00')] },
                    ],
                }),
            ),
        ).toEqual({ date: '2026-07-31', startTime: '08:00' });
    });

    it('has nothing to name when nothing is free', () => {
        expect(firstBookableSlot(slots())).toBeNull();
    });
});

describe('getBookingEmptyReason', () => {
    it('keeps quiet while there is anything to book', () => {
        const reason = getBookingEmptyReason(
            slots({
                days: [
                    {
                        date: '2026-07-30',
                        slots: [
                            {
                                bookableSlotUuid: 'slot-1',
                                startTime: '09:00',
                                endTime: '10:30',
                                vehicleName: 'Toyota Yaris',
                            },
                        ],
                    },
                ],
            }),
        );

        expect(reason).toBeNull();
    });

    it('separates "no hours left" from "no slots"', () => {
        // The endpoint answers an over-long request with an empty day list
        // rather than an error, so both arrive looking the same. Telling the
        // learner to wait for the school would send them to the wrong place.
        expect(
            getBookingEmptyReason(
                slots({ durationPracticeUnits: 2, bookablePracticeUnits: 1.5 }),
            ),
        ).toBe('not-enough-hours');

        expect(
            getBookingEmptyReason(
                slots({ durationPracticeUnits: 2, bookablePracticeUnits: 10 }),
            ),
        ).toBe('no-slots');
    });

    it('counts a day with an empty slot list as nothing to book', () => {
        expect(
            getBookingEmptyReason(
                slots({ days: [{ date: '2026-07-30', slots: [] }] }),
            ),
        ).toBe('no-slots');
    });
});

describe('formatBookableHours', () => {
    it('writes a half hour with a Polish decimal comma', () => {
        expect(formatBookableHours(1.5)).toBe('1,5 h');
        expect(formatBookableHours(10)).toBe('10 h');
    });
});

describe('bookingErrorMessage', () => {
    it('repeats the server sentence about a slot that just went', () => {
        const error = new ApiError(400, 'Błąd żądania.', [
            'Ten termin nie jest już dostępny.',
        ]);

        expect(bookingErrorMessage(error)).toBe(
            'Ten termin nie jest już dostępny.',
        );
    });

    it('explains a bare rejection as a lost race, not a broken app', () => {
        expect(bookingErrorMessage(new ApiError(409, ''))).toMatch(
            /przestał być wolny/,
        );
    });

    it('has something to say about an error it has never seen', () => {
        expect(bookingErrorMessage(new Error('boom'))).toMatch(/Spróbuj/);
    });
});

describe('bookingPolicyNote', () => {
    it('lets the lesson change until its start when the school sets no window', () => {
        expect(bookingPolicyNote(0)).toBe(
            ' Możesz odwołać lub przełożyć jazdę do jej startu. Później godziny tej jazdy przepadają.',
        );
    });

    it('promises nothing while the window is unknown', () => {
        expect(bookingPolicyNote(undefined)).toBe('');
    });
});
