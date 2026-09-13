import { NextResponse, type NextRequest } from 'next/server';

import { SOCIAL_SESSION_ERROR_HREF, authRoutes } from '@/lib/routes';

import {
    SOCIAL_ONBOARDING_TOKEN_COOKIE,
    SOCIAL_ONBOARDING_TOKEN_MAX_AGE_SECONDS,
    socialOnboardingTokenCookieOptions,
} from '../lib/cookies';

export const dynamic = 'force-dynamic';

const buildRedirect = (request: NextRequest, path: string): NextResponse =>
    NextResponse.redirect(new URL(path, request.url));

export function GET(request: NextRequest) {
    const token = request.nextUrl.searchParams.get('token')?.trim();
    if (!token) {
        return buildRedirect(request, SOCIAL_SESSION_ERROR_HREF);
    }

    const response = buildRedirect(
        request,
        authRoutes.socialOnboarding.format(),
    );
    response.cookies.set(SOCIAL_ONBOARDING_TOKEN_COOKIE, token, {
        ...socialOnboardingTokenCookieOptions,
        maxAge: SOCIAL_ONBOARDING_TOKEN_MAX_AGE_SECONDS,
    });
    return response;
}
