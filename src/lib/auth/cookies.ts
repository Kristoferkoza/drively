export const ACCESS_TOKEN_COOKIE = 'drively_access';
export const REFRESH_TOKEN_COOKIE = 'drively_refresh';

export const ACCESS_TOKEN_MAX_AGE_SECONDS = 60 * 15;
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
