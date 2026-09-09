import { BRAND_SLUG } from '@/lib/brand';

export const ACCESS_TOKEN_COOKIE = `${BRAND_SLUG}_access`;
export const REFRESH_TOKEN_COOKIE = `${BRAND_SLUG}_refresh`;

// Says that somebody is signed in, and nothing else. The public pages are
// prerendered, so their header cannot read the session on the server. It is
// readable by the browser precisely because it carries no token.
export const SESSION_FLAG_COOKIE = `${BRAND_SLUG}_signed_in`;

export const sessionFlagCookieOptions = {
    // Not httpOnly on purpose: this one exists to be read by the client.
    httpOnly: false,
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
};

/** Reads the flag out of a raw `document.cookie` string. */
export const hasSessionFlag = (cookieString: string | undefined): boolean => {
    if (!cookieString) return false;

    return cookieString
        .split(';')
        .map((entry) => entry.trim())
        .some((entry) => entry === `${SESSION_FLAG_COOKIE}=1`);
};

// Kept below the backend access-token TTL, so the browser drops the cookie before
// the JWT expires and the middleware refreshes on the next request. A Server
// Component rendering against an expired token would lose the rotated refresh.
export const ACCESS_TOKEN_MAX_AGE_SECONDS = 60 * 13;
export const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export const authCookieOptions = {
    httpOnly: true,
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
};

export interface AuthTokens {
    access: string;
    refresh?: string;
}
