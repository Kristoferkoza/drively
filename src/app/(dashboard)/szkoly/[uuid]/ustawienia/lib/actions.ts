'use server';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessage } from '@/lib/api-errors';
import { schoolRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    schoolSettingsDataUpdateSchema,
    schoolSettingsOrganizationUpdateSchema,
    schoolSettingsPreferencesUpdateSchema,
} from './schemas';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getBooleanValue = (formData: FormData, name: string): boolean => {
    return formData.get(name) === 'true' || formData.get(name) === 'on';
};

const getCoordinateValue = (value: string): number | null => {
    return value === '' ? null : Number(value);
};

const getSettingsPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.settings.format({ schoolUuid }),
    schoolRoutes.settingsData.format({ schoolUuid }),
    schoolRoutes.settingsOrganization.format({ schoolUuid }),
    schoolRoutes.settingsPreferences.format({ schoolUuid }),
];

const buildSettingsPayload = (formData: FormData): Record<string, unknown> => {
    const section = getStringValue(formData, 'section');

    if (section === 'data') {
        const parsed = schoolSettingsDataUpdateSchema.safeParse({
            schoolUuid: getStringValue(formData, 'schoolUuid'),
            section,
            name: getStringValue(formData, 'name'),
            description: getStringValue(formData, 'description'),
            city: getStringValue(formData, 'city'),
            street: getStringValue(formData, 'street'),
            postalCode: getStringValue(formData, 'postalCode'),
            latitude: getStringValue(formData, 'latitude'),
            longitude: getStringValue(formData, 'longitude'),
            phone: getStringValue(formData, 'phone'),
            email: getStringValue(formData, 'email'),
            website: getStringValue(formData, 'website'),
            imageUrl: getStringValue(formData, 'imageUrl'),
            openingHours: getStringValue(formData, 'openingHours'),
        });

        if (!parsed.success) return {};

        return {
            data: {
                name: parsed.data.name,
                description: parsed.data.description,
                city: parsed.data.city,
                street: parsed.data.street,
                postalCode: parsed.data.postalCode,
                latitude: getCoordinateValue(parsed.data.latitude),
                longitude: getCoordinateValue(parsed.data.longitude),
                phone: parsed.data.phone,
                email: parsed.data.email,
                website: parsed.data.website,
                imageUrl: parsed.data.imageUrl,
                openingHours: parsed.data.openingHours,
            },
        };
    }

    if (section === 'organization') {
        const parsed = schoolSettingsOrganizationUpdateSchema.safeParse({
            schoolUuid: getStringValue(formData, 'schoolUuid'),
            section,
            registryNumber: getStringValue(formData, 'registryNumber'),
            registryAuthority: getStringValue(formData, 'registryAuthority'),
        });

        if (!parsed.success) return {};

        return {
            organization: {
                registryNumber: parsed.data.registryNumber,
                registryAuthority: parsed.data.registryAuthority,
            },
        };
    }

    if (section === 'preferences') {
        const parsed = schoolSettingsPreferencesUpdateSchema.safeParse({
            schoolUuid: getStringValue(formData, 'schoolUuid'),
            section,
            isActive: getBooleanValue(formData, 'isActive'),
        });

        if (!parsed.success) return {};

        return {
            preferences: {
                isActive: parsed.data.isActive,
            },
        };
    }

    return {};
};

export const updateSchoolSettingsAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolUuid = getStringValue(formData, 'schoolUuid');
    if (!schoolUuid) {
        return {
            success: false,
            message: 'Brakuje identyfikatora szkoły.',
        };
    }

    const payload = buildSettingsPayload(formData);
    if (Object.keys(payload).length === 0) {
        return {
            success: false,
            message: 'Nie udało się rozpoznać zapisywanej sekcji ustawień.',
        };
    }

    return runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipSettings.format({ schoolUuid }),
                payload,
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać ustawień szkoły.',
            ),
        }),
        revalidate: () => getSettingsPaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Ustawienia szkoły zostały zapisane.',
        }),
        errorMessage: 'Nie udało się zapisać ustawień szkoły.',
        logLabel: 'updateSchoolSettingsAction',
    });
};
