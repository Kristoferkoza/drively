'use server';

import { isRedirectError } from 'next/dist/client/components/redirect-error';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import { getSocialOnboardingTokenCookie } from './cookies';
import { socialOnboardingSchema } from './schemas';
import {
    SocialOnboardingValidationError,
    completeSocialOnboardingService,
} from './service';

// Outside `createMutationAction` for the same reason as the other two auth
// forms: finishing the sign-up ends in a `redirect()`, thrown by Next.
export const completeSocialOnboarding = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const payloadRaw = formData.get('payload');

    if (typeof payloadRaw !== 'string' || payloadRaw.length === 0) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    let payload: unknown;
    try {
        payload = JSON.parse(payloadRaw);
    } catch {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const validated = socialOnboardingSchema.safeParse(payload);
    if (!validated.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const token = await getSocialOnboardingTokenCookie();
    if (!token) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        await completeSocialOnboardingService({
            token,
            firstName: validated.data.firstName,
            lastName: validated.data.lastName,
            birthDate: validated.data.birthDate,
            phone: validated.data.phone,
            confirmData: validated.data.confirmData,
            acceptTerms: validated.data.acceptTerms,
            acceptPrivacy: validated.data.acceptPrivacy,
        });
        return { success: true };
    } catch (error) {
        if (isRedirectError(error)) throw error;

        if (error instanceof SocialOnboardingValidationError) {
            return {
                success: false,
                message: error.message || INVALID_DATA_MESSAGE,
            };
        }

        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
