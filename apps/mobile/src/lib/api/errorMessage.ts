import { ApiError } from './client';
import { firstApiMessage } from './firstApiMessage';

// Re-exported so existing consumers keep importing it from here.
export { firstApiMessage };

/**
 * A sentence the user can act on when a mutation fails.
 *
 * The backend's own message wins whenever there is one, because it is the only
 * line that says what actually happened - typically that somebody else changed
 * the record while this phone held a stale copy. Everything else is the caller's
 * to name: this helper carries no sentence about any particular screen, which is
 * how the previous version ended up telling ten screens that closing a lesson
 * had failed when none of them closes a lesson (L26-HYG-13).
 */
export function apiErrorMessage(
    cause: unknown,
    {
        fallback,
        forbidden = 'Nie masz uprawnień do tej czynności.',
    }: { fallback: string; forbidden?: string },
): string {
    if (!(cause instanceof ApiError)) return fallback;

    const firstSentence = firstApiMessage(cause.data);
    if (firstSentence) return firstSentence;

    // A refusal will not pass on a retry, so "spróbuj ponownie" is the wrong
    // advice and the caller gets to say what to do instead.
    if (cause.status === 403) return forbidden;

    return cause.message || fallback;
}
