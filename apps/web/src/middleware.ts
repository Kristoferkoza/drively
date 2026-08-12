import { NextResponse, type NextRequest } from 'next/server';

/**
 * Exposes the current request path to server components as an `x-pathname`
 * request header. The App Router deliberately hides the pathname from layouts,
 * but the dashboard auth guard needs it: when it redirects an unauthenticated
 * (or expired) visitor to sign in, it must remember where they were heading so
 * `/logowanie?next=...` returns them there instead of the default home page.
 */
export function middleware(request: NextRequest) {
    const headers = new Headers(request.headers);
    headers.set(
        'x-pathname',
        request.nextUrl.pathname + request.nextUrl.search,
    );
    return NextResponse.next({ request: { headers } });
}

export const config = {
    // Everything except Next internals and static files with an extension.
    matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.).*)'],
};
