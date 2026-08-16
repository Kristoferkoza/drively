import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

import {
    ACCESS_TOKEN_COOKIE,
    ACCESS_TOKEN_MAX_AGE_SECONDS,
    REFRESH_TOKEN_COOKIE,
    REFRESH_TOKEN_MAX_AGE_SECONDS,
    SESSION_FLAG_COOKIE,
    authCookieOptions,
    sessionFlagCookieOptions,
    type AuthTokens,
} from '@/lib/auth/cookies';
import {
    DRIVER_ZONE_VISIBLE_ENTRY,
    isDriverZoneRouteHidden,
    isModuleEnabled,
} from '@/lib/feature-flags';
import { authApiPaths } from '@/server/api-paths/auth';

const getAuthUrl = (): string | null => {
    const baseUrl = process.env.INTERNAL_API_URL || process.env.PUBLIC_API_URL;
    if (!baseUrl) return null;

    return new URL(authApiPaths.tokenRefresh.format(), baseUrl).toString();
};

const isAuthTokens = (value: unknown): value is AuthTokens => {
    if (!value || typeof value !== 'object') return false;

    const payload = value as Record<string, unknown>;
    return (
        typeof payload.access === 'string' &&
        payload.access.length > 0 &&
        (payload.refresh === undefined || typeof payload.refresh === 'string')
    );
};

const refreshTokens = async (refresh: string): Promise<AuthTokens | null> => {
    const url = getAuthUrl();
    if (!url) return null;

    try {
        const response = await fetch(url, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refresh }),
            cache: 'no-store',
        });

        if (!response.ok) return null;

        const payload = (await response.json()) as unknown;
        return isAuthTokens(payload) ? payload : null;
    } catch (error) {
        console.error('[proxy] Token refresh failed:', error);
        return null;
    }
};

const setRequestCookie = (
    cookieHeader: string | null,
    name: string,
    value: string,
): string => {
    const cookies = new Map<string, string>();

    cookieHeader
        ?.split(';')
        .map((cookie) => cookie.trim())
        .filter(Boolean)
        .forEach((cookie) => {
            const separatorIndex = cookie.indexOf('=');
            if (separatorIndex === -1) return;

            cookies.set(
                cookie.slice(0, separatorIndex).trim(),
                cookie.slice(separatorIndex + 1).trim(),
            );
        });

    cookies.set(name, value);

    return Array.from(cookies.entries())
        .map(([cookieName, cookieValue]) => `${cookieName}=${cookieValue}`)
        .join('; ');
};

const setResponseAuthCookies = (
    response: NextResponse,
    tokens: AuthTokens,
): void => {
    response.cookies.set(ACCESS_TOKEN_COOKIE, tokens.access, {
        ...authCookieOptions,
        maxAge: ACCESS_TOKEN_MAX_AGE_SECONDS,
    });

    if (tokens.refresh) {
        response.cookies.set(REFRESH_TOKEN_COOKIE, tokens.refresh, {
            ...authCookieOptions,
            maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
        });
    }

    // Renewed with the session, or a week-old flag would outlive nothing and
    // start lying: the header would offer the panel to somebody logged out.
    response.cookies.set(SESSION_FLAG_COOKIE, '1', {
        ...sessionFlagCookieOptions,
        maxAge: REFRESH_TOKEN_MAX_AGE_SECONDS,
    });
};

export async function proxy(request: NextRequest) {
    // Expose the current path to server components as `x-pathname`. The App
    // Router hides the pathname from layouts, but the dashboard auth guard needs
    // it: redirecting an expired visitor to `/logowanie?next=...` has to remember
    // where they were heading. Set once here and carried on every pass-through
    // below, so it reaches the render whichever branch answers.
    const requestHeaders = new Headers(request.headers);
    requestHeaders.set(
        'x-pathname',
        request.nextUrl.pathname + request.nextUrl.search,
    );
    const passThrough = () =>
        NextResponse.next({ request: { headers: requestHeaders } });

    // Driver Zone demo/pilot hiding (L26-DZ-01): redirect the routes the flag
    // hides so a typed or shared link cannot reach them, matching the nav gate.
    if (
        !isModuleEnabled('driverZone') &&
        isDriverZoneRouteHidden(request.nextUrl.pathname)
    ) {
        const target = request.nextUrl.clone();
        target.pathname = DRIVER_ZONE_VISIBLE_ENTRY;
        target.search = '';

        return NextResponse.redirect(target);
    }

    if (request.cookies.has(ACCESS_TOKEN_COOKIE)) {
        return passThrough();
    }

    const refresh = request.cookies.get(REFRESH_TOKEN_COOKIE)?.value;
    if (!refresh) {
        return passThrough();
    }

    const tokens = await refreshTokens(refresh);
    if (!tokens) {
        return passThrough();
    }

    let cookieHeader = setRequestCookie(
        requestHeaders.get('cookie'),
        ACCESS_TOKEN_COOKIE,
        tokens.access,
    );

    if (tokens.refresh) {
        cookieHeader = setRequestCookie(
            cookieHeader,
            REFRESH_TOKEN_COOKIE,
            tokens.refresh,
        );
    }

    requestHeaders.set('cookie', cookieHeader);

    const response = NextResponse.next({
        request: {
            headers: requestHeaders,
        },
    });

    setResponseAuthCookies(response, tokens);

    return response;
}

// Every segment of the (dashboard) route group belongs here. A page render
// cannot write cookies, so a route the middleware does not cover never gets its
// token pair refreshed and persisted: the user is signed out the moment the
// access token expires while sitting on it. `kalendarz` and `platnosci` were
// the two that had been left out.
export const config = {
    matcher: [
        '/',
        '/api/payments/:path*',
        '/api/theory/:path*',
        '/kalendarz/:path*',
        '/moje-kursy/:path*',
        '/platnosci/:path*',
        '/powiadomienia/:path*',
        '/profil/:path*',
        '/strefa-kierowcy',
        '/strefa-kierowcy/:path*',
        '/strona-glowna/:path*',
        '/szkoly/:path*',
        '/teoria/:path*',
        '/wyszukiwarka/:path*',
    ],
};
