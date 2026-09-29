import 'server-only';

import { cache } from 'react';

import { z } from 'zod';

import { authApiPaths } from '../api-paths/auth';
import { backendFetch } from '../backend-fetch';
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

// The backend names the device from the user agent of the request it receives,
// which comes from this server, so every entry read the same. The address stays
// out of it, because the backend derives throttling identity from that request.
export const requestAuthTokens = async (
    email: string,
    password: string,
    userAgent?: string | null,
): Promise<Response> => {
    return backendFetch(authApiPaths.token.format(), {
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
    return backendFetch(authApiPaths.tokenRefresh.format(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
        cache: 'no-store',
    });
};

export const readAuthTokens = async (
    response: Response,
): Promise<AuthTokens> => {
    const raw: unknown = await response.json();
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

// `cache` stores the promise, not the result, because with rotation and
// blacklisting two racing refreshes take the session away from each other. A null
// answer is cached: a dead token stays dead.
export const refreshAuthTokens = cache(async (): Promise<string | null> => {
    const refresh = await getRefreshToken();
    if (!refresh) return null;

    // Rotation is refused where its result cannot be stored: it used to run
    // anyway and swallow the failed cookie write, leaving the browser holding a
    // token the backend blacklisted, and the next navigation signed the user out.
    if (!(await canPersistAuthCookies())) return null;

    const tokens = await getRefreshedAuthTokens(refresh);
    if (!tokens) return null;

    await setAuthCookies({ access: tokens.access, refresh: tokens.refresh });

    return tokens.access;
});
