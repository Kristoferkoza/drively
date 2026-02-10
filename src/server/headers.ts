import 'server-only';

import { cookies } from 'next/headers';

import { parse as parseCookies } from 'set-cookie-parser';

import { getInternalApiUrl } from './env';

const API_URL = getInternalApiUrl();

interface RequestHeadersOptions {
    csrf?: boolean;
    json?: boolean;
}

type BaseHeaders = { Cookie: string; Accept: string };
type EmptyObject = Record<string, never>;

type RequestHeaders<T extends RequestHeadersOptions> = BaseHeaders &
    (T['csrf'] extends true
        ? { 'X-CSRFToken': string; Origin: string; Referer: string }
        : EmptyObject) &
    (T['json'] extends true ? { 'Content-Type': string } : EmptyObject);

const AUTH_COOKIE_NAMES = [
    'drively_access',
    'drively_refresh',
    'csrftoken',
] as const;

const buildCookieHeader = (
    cookieStore: Awaited<ReturnType<typeof cookies>>,
) => {
    const parts: string[] = [];

    for (const name of AUTH_COOKIE_NAMES) {
        const value = cookieStore.get(name)?.value;
        if (value) parts.push(`${name}=${value}`);
    }

    return parts.join('; ');
};

const applySetCookieToNext = async (setCookie: string[]) => {
    const parsed = parseCookies(setCookie);
    const cookieStore = await cookies();

    for (const cookie of parsed) {
        const { name, value, ...options } = cookie;

        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { domain, ...safeOptions } = options;

        cookieStore.set(name, value, {
            ...safeOptions,
            sameSite: safeOptions.sameSite?.toLowerCase() as
                | 'strict'
                | 'lax'
                | 'none'
                | undefined,
        });
    }
};

const ensureCsrfCookie = async () => {
    const cookieStore = await cookies();
    if (cookieStore.get('csrftoken')?.value) return;

    const resp = await fetch(new URL('/api/auth/csrf/', API_URL), {
        method: 'GET',
        cache: 'no-store',
    });

    const setCookie = resp.headers.getSetCookie();
    if (setCookie?.length) {
        await applySetCookieToNext(setCookie);
    }
};

export async function getRequestHeaders<
    T extends RequestHeadersOptions = RequestHeadersOptions,
>(options?: T): Promise<RequestHeaders<T> | null> {
    if (options?.csrf) {
        await ensureCsrfCookie();
    }

    const cookieStore = await cookies();

    const access = cookieStore.get('drively_access')?.value;
    const refresh = cookieStore.get('drively_refresh')?.value;
    const csrfToken = cookieStore.get('csrftoken')?.value;
    if (!access && !refresh) return null;
    if (options?.csrf && !csrfToken) return null;

    const cookieHeader = buildCookieHeader(cookieStore);

    const origin =
        process.env.NEXT_PUBLIC_APP_ORIGIN ?? 'http://localhost:3000';

    return {
        Accept: 'application/json',
        Cookie: cookieHeader,
        ...(options?.csrf &&
            csrfToken && {
                'X-CSRFToken': csrfToken,
                Origin: origin,
                Referer: origin,
            }),
        ...(options?.json && { 'Content-Type': 'application/json' }),
    } as RequestHeaders<T>;
}
