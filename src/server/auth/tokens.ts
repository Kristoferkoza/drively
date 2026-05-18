import 'server-only';

import { cookies } from 'next/headers';

export const ACCESS_TOKEN_COOKIE = 'drively_access';
export const REFRESH_TOKEN_COOKIE = 'drively_refresh';

const ACCESS_TOKEN_MAX_AGE_SECONDS = 60 * 15;
const REFRESH_TOKEN_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

const cookieOptions = {
    httpOnly: true,
    path: '/',
    sameSite: 'lax' as const,
    secure: process.env.NODE_ENV === 'production',
};

export interface AuthTokens {
    access: string;
    refresh?: string;
}

export const getAccessToken = async (): Promise<string | null> => {
    const cookieStore = await cookies();
    return cookieStore.get(ACCESS_TOKEN_COOKIE)?.value ?? null;
};

export const getRefreshToken = async (): Promise<string | null> => {
    const cookieStore = await cookies();
    return cookieStore.get(REFRESH_TOKEN_COOKIE)?.value ?? null;
};

export const setAuthCookies = async ({
    access,
    refresh,
}: AuthTokens): Promise<void> => {
    const cookieStore = await cookies();

    cookieStore.set(ACCESS_TOKEN_COOKIE, access, {
        ...cookieOptions,
        maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    if (refresh) {
        cookieStore.set(REFRESH_TOKEN_COOKIE, refresh, {
            ...cookieOptions,
            maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
        });
    }
};

export const clearAuthCookies = async (): Promise<void> => {
    const cookieStore = await cookies();
    cookieStore.delete(ACCESS_TOKEN_COOKIE);
    cookieStore.delete(REFRESH_TOKEN_COOKIE);
};
