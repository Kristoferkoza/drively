import 'server-only';

import { cookies } from 'next/headers';

import { BRAND_SLUG } from '@/lib/brand';

import { authCookieOptions } from './cookies';
import { sanitizeNextPath } from './next-path';

const REMEMBERED_NEXT_PATH_COOKIE = `${BRAND_SLUG}_auth_next`;
const REMEMBERED_NEXT_PATH_MAX_AGE_SECONDS = 60 * 60 * 24;

export const getRememberedNextPath = async (): Promise<string | null> => {
    const cookieStore = await cookies();
    const value = cookieStore.get(REMEMBERED_NEXT_PATH_COOKIE)?.value;

    return sanitizeNextPath(value);
};

export const rememberNextPath = async (
    nextPath: string | null,
): Promise<void> => {
    const sanitizedNextPath = sanitizeNextPath(nextPath);
    if (!sanitizedNextPath) return;

    const cookieStore = await cookies();
    cookieStore.set(REMEMBERED_NEXT_PATH_COOKIE, sanitizedNextPath, {
        ...authCookieOptions,
        maxAge: REMEMBERED_NEXT_PATH_MAX_AGE_SECONDS,
    });
};

export const clearRememberedNextPath = async (): Promise<void> => {
    const cookieStore = await cookies();
    cookieStore.set(REMEMBERED_NEXT_PATH_COOKIE, '', {
        ...authCookieOptions,
        maxAge: 0,
    });
};
