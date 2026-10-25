import { ApiError, AuthError, NetworkError } from './client';
import { refusalText } from './errorBody';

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

    const sentence = refusalText(cause);
    if (sentence) return sentence;

    // A refusal will not pass on a retry, so "spróbuj ponownie" is the wrong
    // advice and the caller gets to say what to do instead.
    if (cause.status === 403) return forbidden;

    // Only the client's own errors (no connection, expired login) know what happened;
    // a refusal with no sentence (a 502 page, an empty 500) is the screen's to name.
    return cause instanceof NetworkError || cause instanceof AuthError
        ? cause.message
        : fallback;
}
