import { getApiErrorMessage, revalidatePaths } from '@/lib/actions';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    updateDriverZoneUserPreferencesService,
    type DriverZoneUserPreferencesInput,
} from '../api';

const getStringValue = (formData: FormData, key: string): string => {
    const value = formData.get(key);
    return typeof value === 'string' ? value.trim() : '';
};

const getStringList = (formData: FormData, key: string): string[] =>
    formData
        .getAll(key)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

const getBooleanValue = (
    formData: FormData,
    key: string,
    defaultValue: boolean,
): boolean => {
    const values = formData
        .getAll(key)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);
    const lastValue = values.pop();
    if (!lastValue) return defaultValue;
    return lastValue === 'true';
};

const getPreferencesInput = (
    formData: FormData,
): DriverZoneUserPreferencesInput => ({
    city: getStringValue(formData, 'city'),
    courseStage: getStringValue(formData, 'courseStage'),
    licenseCategories: getStringList(formData, 'licenseCategories'),
    topics: getStringList(formData, 'topics'),
    learningCategories: getStringList(formData, 'learningCategories'),
    jobOfferTypes: getStringList(formData, 'jobOfferTypes'),
    interestedInJobOffers: getBooleanValue(
        formData,
        'interestedInJobOffers',
        true,
    ),
    notifyAboutRecommendations: formData
        .getAll('notifyAboutRecommendations')
        .includes('true'),
});

export const updateDriverZoneUserPreferences = async (
    _previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    const input = getPreferencesInput(formData);

    if (!input.interestedInJobOffers && input.jobOfferTypes?.length) {
        return {
            success: false,
            message: 'Nie udało się zapisać preferencji',
            description:
                'Nie można jednocześnie wybrać typów ofert pracy i oznaczyć, że oferty pracy Cię nie interesują.',
        };
    }

    try {
        await updateDriverZoneUserPreferencesService(input);
        revalidatePaths([
            driverZoneRoutes.hub.format(),
            driverZoneRoutes.preferences.format(),
            driverZoneRoutes.forMe.format(),
            driverZoneRoutes.learnerJourney.format(),
        ]);

        return {
            success: true,
            message: 'Preferencje zostały zapisane',
            description:
                'Strefa kierowcy będzie teraz korzystać z odświeżonych preferencji.',
        };
    } catch (error) {
        const message = await getApiErrorMessage(
            error,
            'Nie udało się zapisać preferencji Strefy kierowcy.',
        );
        console.error('[updateDriverZoneUserPreferences] error:', message);

        return {
            success: false,
            message: 'Nie udało się zapisać preferencji',
            description: message,
        };
    }
};
