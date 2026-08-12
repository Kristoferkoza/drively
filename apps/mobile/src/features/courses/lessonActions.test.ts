import { ApiError } from '@/lib/api/client';

import {
    canRescheduleNow,
    cancellationCost,
    hoursUntil,
    lessonActionErrorMessage,
} from './lessonActions';

// A real instant, not a device-local `new Date(y, m, d, ...)`: the lesson times
// below are Warsaw wall-clock (as the backend sends them), so `now` has to be an
// instant too, or the comparison mixes two clocks. This instant IS Warsaw
// 2026-07-29 12:00 (summer, UTC+2), pinned in UTC so the whole suite is
// independent of the machine's timezone - which is exactly the bug being fixed.
const NOW = new Date(Date.UTC(2026, 6, 29, 10, 0));

const lesson = (date: string, startTime: string, status = 'scheduled') => ({
    date,
    startTime,
    status,
});

describe('hoursUntil', () => {
    it('reads the Warsaw wall-clock the calendar sends, whatever the device zone', () => {
        expect(hoursUntil(lesson('2026-07-30', '12:00'), NOW)).toBe(24);
        expect(hoursUntil(lesson('2026-07-29', '18:30'), NOW)).toBe(6.5);
    });

    it('goes negative for a lesson already behind us', () => {
        expect(hoursUntil(lesson('2026-07-29', '09:00'), NOW)).toBe(-3);
    });

    it('answers null rather than NaN for an unreadable time', () => {
        expect(hoursUntil(lesson('', ''), NOW)).toBeNull();
    });

    it('anchors the lesson to Warsaw, not the device: a winter lesson keeps its hour', () => {
        // Warsaw 2026-01-10 08:00 is UTC+1 (standard time); the instant is 07:00
        // UTC. Two hours before it, in UTC, is 05:00 - and hoursUntil must read
        // the lesson as 08:00 Warsaw regardless of where the phone sits.
        const winterNow = new Date(Date.UTC(2026, 0, 10, 5, 0));
        expect(hoursUntil(lesson('2026-01-10', '08:00'), winterNow)).toBe(2);
    });
});

describe('cancellationCost', () => {
    it('is free outside the school window and costly inside it', () => {
        // The window is the whole reason the confirmation exists: inside it the
        // practice hours are forfeited, counted like a no-show.
        expect(cancellationCost(lesson('2026-07-31', '12:00'), 24, NOW)).toBe(
            'free',
        );
        expect(cancellationCost(lesson('2026-07-30', '06:00'), 24, NOW)).toBe(
            'hours-forfeited',
        );
    });

    it('treats the exact boundary as inside the window, like the backend', () => {
        // is_lesson_inside_policy_window uses `now + policy > starts_at`, so
        // exactly `policy` hours away is already inside.
        expect(cancellationCost(lesson('2026-07-30', '12:00'), 24, NOW)).toBe(
            'hours-forfeited',
        );
    });

    it('assumes the costly branch when the time cannot be read', () => {
        // Warning about a loss that does not happen is a smaller harm than
        // staying silent about one that does.
        expect(cancellationCost(lesson('', ''), 24, NOW)).toBe(
            'hours-forfeited',
        );
    });
});

describe('canRescheduleNow', () => {
    it('allows a move only outside the window, like the backend', () => {
        expect(canRescheduleNow(lesson('2026-07-31', '12:00'), 24, NOW)).toBe(
            true,
        );
        expect(canRescheduleNow(lesson('2026-07-30', '06:00'), 24, NOW)).toBe(
            false,
        );
    });

    it('refuses to move anything that is not a confirmed lesson', () => {
        expect(
            canRescheduleNow(
                lesson('2026-07-31', '12:00', 'proposed'),
                24,
                NOW,
            ),
        ).toBe(false);
        expect(
            canRescheduleNow(
                lesson('2026-07-31', '12:00', 'cancelled'),
                24,
                NOW,
            ),
        ).toBe(false);
    });
});

describe('lessonActionErrorMessage', () => {
    it('repeats the rule the backend states, since it is the authority', () => {
        const error = new ApiError(400, 'Błąd żądania.', [
            'Zmiany terminu jazdy są możliwe najpóźniej 24 h przed jej startem. Skontaktuj się ze szkołą.',
        ]);

        expect(lessonActionErrorMessage(error)).toMatch(/najpóźniej 24 h/);
    });

    it('has something to say about an error it has never seen', () => {
        expect(lessonActionErrorMessage(new Error('boom'))).toMatch(/Spróbuj/);
    });
});
