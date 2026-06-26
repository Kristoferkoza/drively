export const ACCESS_TOKEN_COOKIE = 'drively_access';
export const REFRESH_TOKEN_COOKIE = 'drively_refresh';

// Kept intentionally below the backend access-token TTL
// (ACCESS_TOKEN_LIFETIME_MINUTES, default 15 min) so the browser drops the
// access cookie a couple of minutes before the JWT actually expires. The
// middleware then refreshes-and-persists on the next request, so a Server
// Component never renders against an expired token — which would 401 mid-render,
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
