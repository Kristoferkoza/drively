import type { NextResponse } from 'next/server';

import { proxyExamSessionResponse } from '@/app/api/theory/exam-session/lib/django-exam-session';
import { backendFetch } from '@/server';

// One call on a guest session: the visitor's cookie goes out, Django's payload
// is translated for the client, and a renewed cookie comes back with it.
export const forwardGuestExamSession = async (
    request: Request,
    path: string,
    {
        method,
        body,
        errorMessage,
    }: { method: 'GET' | 'POST'; body?: unknown; errorMessage: string },
): Promise<NextResponse> => {
    const cookie = request.headers.get('cookie');
    const response = await backendFetch(path, {
        method,
        cache: 'no-store',
        headers: {
            Accept: 'application/json',
            ...(body === undefined
                ? {}
                : { 'Content-Type': 'application/json' }),
            ...(cookie ? { Cookie: cookie } : {}),
        },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });

    const proxied = await proxyExamSessionResponse(response, errorMessage);
    const setCookie = response.headers.get('set-cookie');
    if (setCookie) proxied.headers.set('set-cookie', setCookie);
    return proxied;
};
