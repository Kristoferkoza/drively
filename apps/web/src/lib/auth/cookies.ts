import { BRAND_SLUG } from '@/lib/brand';

export const ACCESS_TOKEN_COOKIE = `${BRAND_SLUG}_access`;
export const REFRESH_TOKEN_COOKIE = `${BRAND_SLUG}_refresh`;

/**
 * Says that somebody is signed in, and nothing else.
 *
 * The public pages are prerendered for search engines, so their header cannot
 * read the session on the server without turning every one of them dynamic.
 * This flag is readable by the browser precisely because it carries no token
 * and no personal data: it only lets the header offer a way back to the panel
 * instead of inviting a signed-in learner to create the account they have.
 */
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

// Kept intentionally below the backend access-token TTL
// (ACCESS_TOKEN_LIFETIME_MINUTES, default 15 min) so the browser drops the
// access cookie a couple of minutes before the JWT actually expires. The
// middleware then refreshes-and-persists on the next request, so a Server
// Component never renders against an expired token - which would 401 mid-render,
// where cookies can no longer be rewritten and a rotated refresh token would be
// lost. Must stay <= the backend TTL.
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
