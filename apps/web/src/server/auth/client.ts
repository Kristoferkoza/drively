import 'server-only';

import { cache } from 'react';

import { z } from 'zod';

import { authApiPaths } from '../api-paths/auth';
import { backendUrl } from '../env';
import {
    canPersistAuthCookies,
    getRefreshToken,
    setAuthCookies,
    type AuthTokens,
} from './tokens';

const authTokenSchema = z.object({
    access: z.string().min(1),
    refresh: z.string().min(1).optional(),
});

/**
 * Signs in against the backend, carrying the browser that is actually signing
 * in.
 *
 * The backend names the device in the login history from the user agent of the
 * request it receives, and the request it receives comes from this server. Every
 * entry therefore read "Przeglądarka na urządzeniu", which is the same answer
 * for a phone, a stolen session and a laptop: a security screen that cannot
 * tell them apart is not one. The address stays out of it on purpose, because
 * the backend derives the throttling identity from the same request.
 */
export const requestAuthTokens = async (
    email: string,
    password: string,
    userAgent?: string | null,
): Promise<Response> => {
    return fetch(backendUrl(authApiPaths.token.format()), {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...(userAgent ? { 'User-Agent': userAgent } : {}),
        },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
    });
};

const requestTokenRefresh = async (refresh: string): Promise<Response> => {
    return fetch(backendUrl(authApiPaths.tokenRefresh.format()), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
        cache: 'no-store',
    });
};

export const readAuthTokens = async (
    response: Response,
): Promise<AuthTokens> => {
    const raw = await response.json();
    return authTokenSchema.parse(raw);
};

const getRefreshedAuthTokens = async (
    refresh: string,
): Promise<AuthTokens | null> => {
    try {
        const response = await requestTokenRefresh(refresh);
        if (!response.ok) return null;

        return await readAuthTokens(response);
    } catch (error) {
        console.error('[getRefreshedAuthTokens] API error:', error);
        return null;
    }
};

/**
 * One token refresh per request, shared by everything that needs it.
 *
 * `cache` stores the promise, not the result, so parallel fetches that all hit
 * 401 in the same request await the same call instead of starting their own.
 * That matters more than the wasted round trips: with `ROTATE_REFRESH_TOKENS`
 * and `BLACKLIST_AFTER_ROTATION` each refresh invalidates the previous refresh
 * token, so two racing calls take the session away from each other.
 *
 * `proxy.ts` refreshes first on an ordinary navigation and is the only place
 * that can reliably write cookies, which leaves this path covering the window
 * where a token passes the proxy and expires while the page is still
 * rendering. In that window a server action or a route handler can still
 * rotate, because both may store the result; a render may not, and says so.
 *
 * A null answer is cached on purpose: if the refresh token is dead, it stays
 * dead for the rest of the request.
 */
export const refreshAuthTokens = cache(async (): Promise<string | null> => {
    const refresh = await getRefreshToken();
    if (!refresh) return null;

    // Rotation is refused where its result cannot be stored. The refresh used
    // to run anyway and swallow the failed cookie write, which served that one
    // render and left the browser holding the token the backend blacklisted in
    // the same breath: the next navigation signed a live session out. A render
    // that reaches here answers "not signed in" instead, and the middleware,
    // which can write cookies, refreshes on the request after it.
    if (!(await canPersistAuthCookies())) return null;

    const tokens = await getRefreshedAuthTokens(refresh);
    if (!tokens) return null;

    await setAuthCookies({ access: tokens.access, refresh: tokens.refresh });

    return tokens.access;
});
