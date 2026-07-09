import { NextResponse, type NextRequest } from 'next/server';

import { z } from 'zod';

import {
    ACCESS_TOKEN_COOKIE,
    ACCESS_TOKEN_MAX_AGE_SECONDS,
    REFRESH_TOKEN_COOKIE,
    REFRESH_TOKEN_MAX_AGE_SECONDS,
    authCookieOptions,
} from '@/lib/auth/cookies';
import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { claimGuestTheoryExamSessions } from '@/server/guest-theory-exam';

export const dynamic = 'force-dynamic';

const authTokensSchema = z.object({
    access: z.string().min(1),
    refresh: z.string().min(1).optional(),
});

const buildRedirect = (request: NextRequest, path: string): NextResponse =>
    NextResponse.redirect(new URL(path, request.url));

const redirectToLoginError = (request: NextRequest): NextResponse =>
    buildRedirect(request, '/logowanie?socialAuthError=invalid_session');

export async function GET(request: NextRequest) {
    const token = request.nextUrl.searchParams.get('token');
    if (!token) return redirectToLoginError(request);

    let response: Response;
    try {
        response = await fetch(
            new URL(
                authApiPaths.socialSession.format(),
                getInternalApiUrl(),
            ).toString(),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
                cache: 'no-store',
            },
        );
    } catch (error) {
        console.error('[socialLoginCallback] API error:', error);
        return redirectToLoginError(request);
    }

    if (!response.ok) return redirectToLoginError(request);

    const payload = await response.json().catch(() => null);
    const tokens = authTokensSchema.safeParse(payload);
    if (!tokens.success) return redirectToLoginError(request);

    await claimGuestTheoryExamSessions({
        accessToken: tokens.data.access,
        cookieHeader: request.headers.get('cookie'),
    });

    const redirectResponse = buildRedirect(request, '/strona-glowna');
    redirectResponse.cookies.set(ACCESS_TOKEN_COOKIE, tokens.data.access, {
        ...authCookieOptions,
        maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    if (tokens.data.refresh) {
        redirectResponse.cookies.set(
            REFRESH_TOKEN_COOKIE,
            tokens.data.refresh,
            {
                ...authCookieOptions,
                maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
            },
        );
    }

    return redirectResponse;
}
