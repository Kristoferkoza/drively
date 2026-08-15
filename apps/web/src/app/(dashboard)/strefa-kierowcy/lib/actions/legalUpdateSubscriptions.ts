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
import { getDriverZoneErrorFormState } from './errorState';
import { getLegalUpdateSubscriptionFormInput } from './parsers';
import { getLegalUpdateSubscriptionRevalidationPaths } from './revalidationPaths';

const INVALID_SUBSCRIPTION_DATA_MESSAGE =
    'Nieprawidłowe dane powiadomienia o zmianach prawnych.';
const UNEXPECTED_SUBSCRIPTION_ERROR_MESSAGE =
    'Nie udało się zapisać subskrypcji aktualizacji prawnych.';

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

const createLegalUpdateSubscriptionMutation = createMutationAction<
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

export const createLegalUpdateSubscription = async (
    previousState: LegalUpdateSubscriptionFormState,
    formData: FormData,
): Promise<LegalUpdateSubscriptionFormState> => {
    return await createLegalUpdateSubscriptionMutation(previousState, formData);
};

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
