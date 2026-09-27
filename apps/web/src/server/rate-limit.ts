import 'server-only';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { TOO_MANY_REQUESTS_STATUS } from '@/lib/rate-limit-copy';

export { TOO_MANY_REQUESTS_STATUS };
const RATE_LIMIT_PATH = '/limit-zapytan';

// DRF sets `Retry-After` on every throttled response, so the number is never
// guessed. Anything unparseable becomes null and the screen says so.
export const readRetryAfterSeconds = (response: Response): number | null => {
    const header = response.headers.get('retry-after');
    if (!header) return null;
    const seconds = Number.parseInt(header, 10);
    return Number.isFinite(seconds) && seconds >= 0 ? seconds : null;
};

// The boundary cannot recover the reason: Next strips a Server Component error's
// message in production and leaves a digest. `redirect` throws, so this never
// returns and the caller must not wrap it in a try/catch.
export const redirectToRateLimitNotice = async (
    retryAfterSeconds: number | null,
): Promise<never> => {
    const params = new URLSearchParams();
    if (retryAfterSeconds !== null) params.set('za', String(retryAfterSeconds));
    const returnPath = (await headers()).get('x-pathname');
    if (returnPath) params.set('wroc', returnPath);
    const query = params.toString();
    redirect(query ? `${RATE_LIMIT_PATH}?${query}` : RATE_LIMIT_PATH);
};
