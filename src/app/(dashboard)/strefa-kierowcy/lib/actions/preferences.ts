'use server';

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

const getPreferencesInput = (
    formData: FormData,
): DriverZoneUserPreferencesInput => ({
    city: getStringValue(formData, 'city'),
    courseStage: getStringValue(formData, 'courseStage'),
    licenseCategories: getStringList(formData, 'licenseCategories'),
    topics: getStringList(formData, 'topics'),
    learningCategories: getStringList(formData, 'learningCategories'),
    jobOfferTypes: getStringList(formData, 'jobOfferTypes'),
    notifyAboutRecommendations: formData
        .getAll('notifyAboutRecommendations')
        .includes('true'),
});

export const updateDriverZoneUserPreferences = async (
    formData: FormData,
): Promise<void> => {
    await updateDriverZoneUserPreferencesService(getPreferencesInput(formData));
    revalidatePaths([
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.preferences.format(),
    ]);
};
