import { revalidatePaths } from '@/lib/actions';
import { parseApiErrorMessageFromUnknown } from '@/lib/api-errors';
import { getStringArrayValue, getStringValue } from '@/lib/forms/formData';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    updateDriverZoneUserPreferencesService,
    type DriverZoneUserPreferencesInput,
} from '../api';

const getPreferencesInput = (
    formData: FormData,
): DriverZoneUserPreferencesInput => ({
    city: getStringValue(formData, 'city'),
    courseStage: getStringValue(formData, 'courseStage'),
    licenseCategories: getStringArrayValue(formData, 'licenseCategories'),
    topics: getStringArrayValue(formData, 'topics'),
    learningCategories: getStringArrayValue(formData, 'learningCategories'),
    notifyAboutRecommendations: formData
        .getAll('notifyAboutRecommendations')
        .includes('true'),
});

export const updateDriverZoneUserPreferences = async (
    _previousState: FormState,
    formData: FormData,
): Promise<FormState> => {
    const input = getPreferencesInput(formData);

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
        const message = await parseApiErrorMessageFromUnknown(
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
