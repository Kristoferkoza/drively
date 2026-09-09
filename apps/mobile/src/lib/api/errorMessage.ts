import { ApiError } from './client';
import { firstApiMessage } from './firstApiMessage';

// Re-exported so existing consumers keep importing it from here.
export { firstApiMessage };

// The backend's own message wins whenever there is one, because it is the only line
// saying what actually happened. Everything else is the caller's to name: the
// previous version told ten screens a lesson had failed to close.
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
