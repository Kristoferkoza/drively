import 'server-only';

import { cookies } from 'next/headers';

import { authCookieOptions } from '@/lib/auth/cookies';
import { BRAND_SLUG } from '@/lib/brand';

export const SOCIAL_ONBOARDING_TOKEN_COOKIE = `${BRAND_SLUG}_social_onboarding`;
export const SOCIAL_ONBOARDING_TOKEN_MAX_AGE_SECONDS = 60 * 10;

export const socialOnboardingTokenCookieOptions = {
    ...authCookieOptions,
    path: '/rejestracja/social/uzupelnij',
};

export const getSocialOnboardingTokenCookie = async (): Promise<
    string | null
> => {
    const cookieStore = await cookies();
    return cookieStore.get(SOCIAL_ONBOARDING_TOKEN_COOKIE)?.value ?? null;
};

export const clearSocialOnboardingTokenCookie = async (): Promise<void> => {
    const cookieStore = await cookies();
    cookieStore.set(SOCIAL_ONBOARDING_TOKEN_COOKIE, '', {
        ...socialOnboardingTokenCookieOptions,
        maxAge: 0,
    });
};
