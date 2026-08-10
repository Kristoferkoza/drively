import 'server-only';

import { redirect } from 'next/navigation';

import { TOO_MANY_REQUESTS_STATUS } from '@/lib/rate-limit-copy';

export { TOO_MANY_REQUESTS_STATUS };
export const RATE_LIMIT_PATH = '/limit-zapytan';

/**
 * Seconds the caller has to wait, read from the server's own answer.
 *
 * DRF sets `Retry-After` on every throttled response (`views.py`, the
 * `exc.wait` branch), so the number does not have to be guessed or hardcoded
 * next to the rate. Anything unparseable becomes null and the screen then says
 * "in a moment" rather than inventing a duration.
 */
export const readRetryAfterSeconds = (response: Response): number | null => {
    const header = response.headers.get('retry-after');
    if (!header) return null;
    const seconds = Number.parseInt(header, 10);
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
};

/**
 * Leaves the current render and explains the limit instead of crashing.
 *
 * A throttled read used to become an HttpError, reach the route error boundary
 * and render "Ups, wystąpił nieoczekiwany błąd" - a product failure, for
 * something the backend had already described precisely. The boundary cannot
 * recover the real reason either: Next strips a Server Component error's message
 * in production and leaves only a digest, so the status is unreadable by the time
 * anything client-side sees it. The only place that still knows is here.
 *
 * `redirect` throws, so this never returns; the caller must not wrap it in a
 * try/catch that swallows or logs the redirect.
 */
export const redirectToRateLimitNotice = (
    retryAfterSeconds: number | null,
    returnPath?: string,
): never => {
    const params = new URLSearchParams();
    if (retryAfterSeconds !== null) params.set('za', String(retryAfterSeconds));
    if (returnPath) params.set('wroc', returnPath);
    const query = params.toString();
    redirect(query ? `${RATE_LIMIT_PATH}?${query}` : RATE_LIMIT_PATH);
};
