import 'server-only';

import { cookies } from 'next/headers';

import {
    ACCESS_TOKEN_COOKIE,
    ACCESS_TOKEN_MAX_AGE_SECONDS,
    REFRESH_TOKEN_COOKIE,
    REFRESH_TOKEN_MAX_AGE_SECONDS,
    SESSION_FLAG_COOKIE,
    authCookieOptions,
    sessionFlagCookieOptions,
    type AuthTokens,
} from '@/lib/auth/cookies';

export { type AuthTokens } from '@/lib/auth/cookies';

export const getAccessToken = async (): Promise<string | null> => {
    const cookieStore = await cookies();
    return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
};

export const getRefreshToken = async (): Promise<string | null> => {
    const cookieStore = await cookies();
    return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
};

/**
 * Whether this context can persist a cookie at all.
 *
 * A render cannot: Next allows writes only from a server action or a route
 * handler. That distinction decides whether a token refresh may happen here,
 * because the backend rotates refresh tokens and blacklists the previous one.
 * A rotation whose result cannot be stored buys one successful request and
 * leaves the browser holding a token the backend has just killed, so the next
 * navigation signs a live session out.
 *
 * The probe rewrites the session flag with the value it already carries, which
 * is a no-op wherever it succeeds and throws wherever a write is refused. It
 * says nothing new about the reader either: only a request that already has a
 * refresh token asks this question.
 */
export const canPersistAuthCookies = async (): Promise<boolean> => {
    const cookieStore = await cookies();

    try {
        cookieStore.set(SESSION_FLAG_COOKIE, '1', {
            ...sessionFlagCookieOptions,
            maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
        });
        return true;
    } catch {
        return false;
    }
};

export const setAuthCookies = async ({
    access,
    refresh,
}: AuthTokens): Promise<void> => {
    const cookieStore = await cookies();

    cookieStore.set(ACCESS_TOKEN_COOKIE, access, {
        ...authCookieOptions,
        maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    if (refresh) {
        cookieStore.set(REFRESH_TOKEN_COOKIE, refresh, {
            ...authCookieOptions,
            maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
        });
    }

    // Lives as long as the session itself, so the prerendered public header can
    // tell a signed-in reader from a visitor without reading a token.
    cookieStore.set(SESSION_FLAG_COOKIE, '1', {
        ...sessionFlagCookieOptions,
        maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
    });
};

export const clearAuthCookies = async (): Promise<void> => {
    const cookieStore = await cookies();
    cookieStore.delete(ACCESS_TOKEN_COOKIE);
    cookieStore.delete(REFRESH_TOKEN_COOKIE);
    cookieStore.delete(SESSION_FLAG_COOKIE);
};
