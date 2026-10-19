import { redirect } from 'next/navigation';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { dashboardRoutes } from '@/lib/routes';
import { readAuthTokens, setAuthCookies } from '@/server';

import { clearSocialOnboardingTokenCookie } from './cookies';
import { completeSocialOnboardingGateway } from './gateway';
import type { SocialOnboardingApiPayload } from './schemas';

export class SocialOnboardingValidationError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'SocialOnboardingValidationError';
        Object.setPrototypeOf(this, SocialOnboardingValidationError.prototype);
    }
}

class SocialOnboardingUnexpectedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'SocialOnboardingUnexpectedError';
        Object.setPrototypeOf(this, SocialOnboardingUnexpectedError.prototype);
    }
}

const SOCIAL_ONBOARDING_FALLBACK_MESSAGE =
    'Nie udało się dokończyć rejestracji. Sprawdź dane i spróbuj ponownie.';

export const completeSocialOnboardingService = async (
    payload: SocialOnboardingApiPayload,
) => {
    let response: Response;

    try {
        response = await completeSocialOnboardingGateway(payload);
    } catch (error) {
        console.error('[completeSocialOnboardingService] API error:', error);
        throw new SocialOnboardingUnexpectedError(
            'Social onboarding request failed',
        );
    }

    if (response.status === 200) {
        const tokens = await readAuthTokens(response);
        await clearSocialOnboardingTokenCookie();
        await setAuthCookies(tokens);
        redirect(dashboardRoutes.home.format());
    }

    if (response.status === 400 || response.status === 401) {
        throw new SocialOnboardingValidationError(
            await parseApiErrorMessage(
                response,
                SOCIAL_ONBOARDING_FALLBACK_MESSAGE,
            ),
        );
    }

    throw new SocialOnboardingUnexpectedError(
        `Social onboarding answered ${response.status}`,
    );
};
