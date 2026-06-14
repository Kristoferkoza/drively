import { redirect } from 'next/navigation';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { revalidatePaths } from '@/lib/actions';
import { driverZoneRoutes } from '@/lib/routes';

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

const getPreferencesRedirectUrl = (status: string): string => {
    const params = new URLSearchParams({ preferencesStatus: status });
    return `${driverZoneRoutes.preferences.format()}?${params.toString()}`;
};

export const updateDriverZoneUserPreferences = async (
    formData: FormData,
): Promise<void> => {
    const input = getPreferencesInput(formData);

    if (!input.interestedInJobOffers && input.jobOfferTypes?.length) {
        redirect(getPreferencesRedirectUrl('job-interest-conflict'));
    }

    let redirectStatus = 'saved';

    try {
        await updateDriverZoneUserPreferencesService(input);
        revalidatePaths([
            driverZoneRoutes.hub.format(),
            driverZoneRoutes.preferences.format(),
            driverZoneRoutes.forMe.format(),
            driverZoneRoutes.learnerJourney.format(),
        ]);
    } catch (error) {
        redirectStatus = 'error';

        if (error instanceof Response) {
            const message = await parseApiErrorMessage(
                error,
                'Nie udało się zapisać preferencji Strefy kierowcy.',
            );
            console.error(
                '[updateDriverZoneUserPreferences] API error:',
                message,
            );
        } else {
            console.error('[updateDriverZoneUserPreferences] error:', error);
        }
    }

    redirect(getPreferencesRedirectUrl(redirectStatus));
};
