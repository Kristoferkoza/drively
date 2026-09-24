'use server';

import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import type { FormState } from '@/types/form-state';

import {
    invalidAuthForm,
    parseAuthPayload,
    runRedirectingAction,
} from '../../../../lib/actions';
import { getSocialOnboardingTokenCookie } from './cookies';
import { socialOnboardingSchema } from './schemas';
import {
    SocialOnboardingValidationError,
    completeSocialOnboardingService,
} from './service';

export const completeSocialOnboarding = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const data = parseAuthPayload(formData, socialOnboardingSchema);
    if (!data) return invalidAuthForm;

    const token = await getSocialOnboardingTokenCookie();
    if (!token) return invalidAuthForm;

    return runRedirectingAction(
        () =>
            completeSocialOnboardingService({
                token,
                firstName: data.firstName,
                lastName: data.lastName,
                birthDate: data.birthDate,
                phone: data.phone,
                confirmData: data.confirmData,
                acceptTerms: data.acceptTerms,
                acceptPrivacy: data.acceptPrivacy,
            }),
        (error) =>
            error instanceof SocialOnboardingValidationError
                ? {
                      success: false,
                      message: error.message || INVALID_DATA_MESSAGE,
                  }
                : undefined,
    );
};
