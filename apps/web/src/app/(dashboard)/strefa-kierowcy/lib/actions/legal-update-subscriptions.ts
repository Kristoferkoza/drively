'use server';

import { createMutationAction, revalidatePaths } from '@/lib/actions';

import {
    createLegalUpdateSubscriptionService,
    deleteLegalUpdateSubscriptionService,
    updateLegalUpdateSubscriptionService,
} from '../api';
import type {
    DriverZoneLegalUpdateSubscription,
    LegalUpdateSubscriptionFormData,
    LegalUpdateSubscriptionFormField,
    LegalUpdateSubscriptionFormState,
} from '../schemas';
import { getDriverZoneErrorFormState } from './error-state';
import { getLegalUpdateSubscriptionFormInput } from './parsers';
import { getLegalUpdateSubscriptionRevalidationPaths } from './revalidation-paths';

const INVALID_SUBSCRIPTION_DATA_MESSAGE =
    'Nieprawidłowe dane powiadomienia o zmianach prawnych.';
const UNEXPECTED_SUBSCRIPTION_ERROR_MESSAGE =
    'Nie udało się zapisać powiadomienia o zmianach prawnych.';

const SUBSCRIPTION_FIELD_MAP: Partial<
    Record<string, LegalUpdateSubscriptionFormField>
> = {
    name: 'name',
    city: 'city',
    licenseCategory: 'licenseCategory',
    legalScope: 'legalScope',
    legalImpactLevel: 'legalImpactLevel',
    importantOnly: 'importantOnly',
};

export const createLegalUpdateSubscription = createMutationAction<
    LegalUpdateSubscriptionFormData,
    DriverZoneLegalUpdateSubscription,
    LegalUpdateSubscriptionFormState
>({
    parse: getLegalUpdateSubscriptionFormInput,
    mutate: createLegalUpdateSubscriptionService,
    revalidate: () => getLegalUpdateSubscriptionRevalidationPaths(),
    success: () => ({
        success: true,
        message: 'Powiadomienie o zmianach prawnych zostało utworzone.',
    }),
    catchError: ({ error }) =>
        getDriverZoneErrorFormState(
            error,
            UNEXPECTED_SUBSCRIPTION_ERROR_MESSAGE,
            SUBSCRIPTION_FIELD_MAP,
        ),
    invalidMessage: INVALID_SUBSCRIPTION_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SUBSCRIPTION_ERROR_MESSAGE,
    logLabel: 'createLegalUpdateSubscription',
});

export const toggleLegalUpdateSubscription = async (
    subscriptionUuid: string,
    isActive: boolean,
    _formData?: FormData,
): Promise<void> => {
    await updateLegalUpdateSubscriptionService(subscriptionUuid, { isActive });
    revalidatePaths(getLegalUpdateSubscriptionRevalidationPaths());
};

export const deleteLegalUpdateSubscription = async (
    subscriptionUuid: string,
    _formData?: FormData,
): Promise<void> => {
    await deleteLegalUpdateSubscriptionService(subscriptionUuid);
    revalidatePaths(getLegalUpdateSubscriptionRevalidationPaths());
};
