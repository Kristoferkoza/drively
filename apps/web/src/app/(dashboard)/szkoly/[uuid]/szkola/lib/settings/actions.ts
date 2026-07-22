'use server';

import {
    responseSucceeded,
    revalidatePaths,
    runMutationAction,
} from '@/lib/actions';
import { parseApiErrorMessage, throwApiErrorResponse } from '@/lib/api-errors';
import { getBooleanValue, getStringValue } from '@/lib/forms/formData';
import type {
    MediaUploadLimit,
    MediaUploadResult,
} from '@/lib/media-upload-limits';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/formState';

import {
    rawSchoolSettingsSchema,
    schoolSettingsDataUpdateSchema,
    schoolSettingsOrganizationUpdateSchema,
    schoolSettingsPreferencesUpdateSchema,
} from './schemas';

const getCoordinateValue = (value: string): number | null => {
    return value === '' ? null : Number(value);
};

const getSettingsPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.schoolData.format({ schoolUuid }),
    schoolRoutes.schoolOrganization.format({ schoolUuid }),
    schoolRoutes.schoolPreferences.format({ schoolUuid }),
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
                openingHours: parsed.data.openingHours,
            },
        };
    }

    if (section === 'organization') {
        const parsed = schoolSettingsOrganizationUpdateSchema.safeParse({
            schoolUuid: getStringValue(formData, 'schoolUuid'),
            section,
            joinCodeEnabled: getBooleanValue(formData, 'joinCodeEnabled'),
            registryNumber: getStringValue(formData, 'registryNumber'),
            registryAuthority: getStringValue(formData, 'registryAuthority'),
        });

        if (!parsed.success) return {};

        return {
            organization: {
                joinCodeEnabled: parsed.data.joinCodeEnabled,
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
            cancellationPolicyHours: getStringValue(
                formData,
                'cancellationPolicyHours',
            ),
        });

        if (!parsed.success) return {};

        return {
            preferences: {
                isActive: parsed.data.isActive,
                cancellationPolicyHours: Number(
                    parsed.data.cancellationPolicyHours,
                ),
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

const getPublicSchoolPaths = (schoolUuid: string) => [
    searchRoutes.schools.format(),
    searchRoutes.school.format({ schoolUuid }),
];

const revalidateSchoolMediaPaths = (schoolUuid: string) => {
    revalidatePaths([
        ...getSettingsPaths(schoolUuid),
        ...getPublicSchoolPaths(schoolUuid),
    ]);
};

const parseSchoolSettingsResponse = async (response: Response) => {
    const raw = await response.json();
    return rawSchoolSettingsSchema.parse(raw);
};

export const uploadSchoolCoverImageAction = async (
    schoolUuid: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipSettingsCoverImage.format({ schoolUuid }),
        formData,
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować zdjęcia szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolUuid);
    return {
        imageUrl: settings.data.imageUrl,
        uploadLimit: settings.data.mediaLimits.coverImage,
    };
};

export const deleteSchoolCoverImageAction = async (
    schoolUuid: string,
): Promise<MediaUploadLimit | undefined> => {
    const response = await api.del(
        schoolsApiPaths.membershipSettingsCoverImage.format({ schoolUuid }),
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć zdjęcia szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolUuid);
    return settings.data.mediaLimits.coverImage;
};

export const uploadSchoolLogoAction = async (
    schoolUuid: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipSettingsLogo.format({ schoolUuid }),
        formData,
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować logo szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolUuid);
    return {
        imageUrl: settings.data.logoUrl,
        uploadLimit: settings.data.mediaLimits.logo,
    };
};

export const deleteSchoolLogoAction = async (
    schoolUuid: string,
): Promise<MediaUploadLimit | undefined> => {
    const response = await api.del(
        schoolsApiPaths.membershipSettingsLogo.format({ schoolUuid }),
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć logo szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolUuid);
    return settings.data.mediaLimits.logo;
};

// ONB-03: rotation is its own action, not part of the settings save. Replacing
// the code is irreversible for everyone still holding the old one, so it must
// not ride along with an unrelated "Zapisz organizację" click.
export const rotateSchoolJoinCodeAction = async (
    schoolUuid: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipSettingsJoinCodeRotate.format({
                    schoolUuid,
                }),
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się wygenerować nowego kodu.',
            ),
        }),
        revalidate: () => getSettingsPaths(schoolUuid),
        success: () => ({
            success: true,
            message:
                'Nowy kod dołączenia jest już aktywny. Stary przestał działać.',
        }),
        errorMessage: 'Nie udało się wygenerować nowego kodu.',
        logLabel: 'rotateSchoolJoinCodeAction',
    });
