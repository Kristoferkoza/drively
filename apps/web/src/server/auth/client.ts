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

// The backend names the device in the login history from the user agent of the
// request it receives, and that request comes from this server, so every entry
// read the same for a phone, a stolen session and a laptop. The address stays
// out of it on purpose, because the backend derives the throttling identity
// from the same request.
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

// One token refresh per request, shared by everything that needs it. `cache`
// stores the promise, not the result, because with rotation and blacklisting
// two racing refreshes take the session away from each other. `proxy.ts`
// refreshes first on a navigation, so this path covers only the window where a
// token expires mid-render. A null answer is cached: a dead token stays dead.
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
