import { revalidatePaths } from '@/lib/actions';
import { getBooleanValue, getStringValue } from '@/lib/forms/formData';

import {
    createLegalUpdateSubscriptionService,
    deleteLegalUpdateSubscriptionService,
    updateLegalUpdateSubscriptionService,
    type DriverZoneLegalUpdateSubscriptionInput,
} from '../api';
import { getLegalUpdateSubscriptionRevalidationPaths } from './revalidationPaths';

const getLegalUpdateSubscriptionInput = (
    formData: FormData,
): DriverZoneLegalUpdateSubscriptionInput => ({
    name: getStringValue(formData, 'name'),
    city: getStringValue(formData, 'city'),
    licenseCategory: getStringValue(formData, 'licenseCategory'),
    legalScope: getStringValue(formData, 'legalScope'),
    legalImpactLevel: getStringValue(formData, 'legalImpactLevel'),
    importantOnly: getBooleanValue(formData, 'importantOnly'),
});

export const createLegalUpdateSubscription = async (
    formData: FormData,
): Promise<void> => {
    await createLegalUpdateSubscriptionService(
        getLegalUpdateSubscriptionInput(formData),
    );
    revalidatePaths(getLegalUpdateSubscriptionRevalidationPaths());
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
