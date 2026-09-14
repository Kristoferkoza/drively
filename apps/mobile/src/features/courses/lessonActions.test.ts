import { ApiError } from '@/lib/api/client';

import { lessonActionErrorMessage, lessonActionState } from './lessonActions';

const lesson = (
    overrides: Partial<Parameters<typeof lessonActionState>[0]> = {},
) => ({
    status: 'scheduled',
    canReschedule: true,
    canCancel: true,
    cancellationCost: 'free' as const,
    ...overrides,
});

describe('lessonActionState', () => {
    it('reads the move and the cost off the event instead of a clock', () => {
        expect(lessonActionState(lesson())).toEqual({
            canMove: true,
            cost: 'free',
        });
    });

    it('offers cancelling only, at a cost, inside the school window', () => {
        expect(
            lessonActionState(
                lesson({
                    canReschedule: false,
                    cancellationCost: 'hours_forfeited',
                }),
            ),
        ).toEqual({ canMove: false, cost: 'hours_forfeited' });
    });

    it('offers nothing once the lesson started or is not a confirmed one', () => {
        expect(
            lessonActionState(
                lesson({
                    canReschedule: false,
                    canCancel: false,
                    cancellationCost: 'hours_forfeited',
                }),
            ),
        ).toBeNull();
        expect(lessonActionState(lesson({ status: 'proposed' }))).toBeNull();
        expect(lessonActionState(lesson({ status: 'cancelled' }))).toBeNull();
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
