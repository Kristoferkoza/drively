import type { NextResponse } from 'next/server';

import { getInternalApiUrl } from '@/server';

const getPublicTheoryApiUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

const copyGuestExamCookie = (source: Response, target: NextResponse): void => {
    const setCookie = source.headers.get('set-cookie');
    if (!setCookie) return;

    target.headers.set('set-cookie', setCookie);
};

export const getForwardedCookieHeader = (
    request: Request,
): HeadersInit | undefined => {
    const cookie = request.headers.get('cookie');
    if (!cookie) return undefined;

    return { Cookie: cookie };
};

export const fetchPublicTheoryApi = (
    path: string,
    init: RequestInit,
): Promise<Response> => {
    return fetch(getPublicTheoryApiUrl(path), {
        ...init,
        cache: 'no-store',
    });
};

export const withGuestExamCookie = (
    source: Response,
    target: NextResponse,
): NextResponse => {
    copyGuestExamCookie(source, target);
    return target;
};
