'use server';

import {
    responseSucceeded,
    revalidatePaths,
    runMutationAction,
} from '@/lib/actions';
import { parseApiErrorMessage, throwApiErrorResponse } from '@/lib/api-errors';
import { getStringValue } from '@/lib/forms/form-data';
import type {
    MediaUploadLimit,
    MediaUploadResult,
} from '@/lib/media-upload-limits';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import { buildJoinCodeEnabledPayload, buildSettingsPayload } from './payload';
import { rawSchoolSettingsSchema } from './schemas';

const getSettingsPaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.schoolData.format({ schoolSlug }),
    schoolRoutes.schoolOrganization.format({ schoolSlug }),
    schoolRoutes.schoolPreferences.format({ schoolSlug }),
];

export const updateSchoolSettingsAction = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const schoolSlug = getStringValue(formData, 'schoolSlug');
    if (!schoolSlug) {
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
                schoolsApiPaths.membershipSettings.format({ schoolSlug }),
                {
                    ...payload,
                    expectedUpdatedAt: getStringValue(
                        formData,
                        'expectedUpdatedAt',
                    ),
                },
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać ustawień szkoły.',
            ),
        }),
        revalidate: () => getSettingsPaths(schoolSlug),
        success: () => ({
            success: true,
            message: 'Ustawienia szkoły zostały zapisane.',
        }),
        errorMessage: 'Nie udało się zapisać ustawień szkoły.',
        logLabel: 'updateSchoolSettingsAction',
    });
};

// The search area still addresses a school by uuid, which panel routes no
// longer carry. Only the list is revalidated by path; the school's
// own search page reads behind auth, so it is dynamic anyway.
const getPublicSchoolPaths = () => [searchRoutes.schools.format()];

const revalidateSchoolMediaPaths = (schoolSlug: string) => {
    revalidatePaths([
        ...getSettingsPaths(schoolSlug),
        ...getPublicSchoolPaths(),
    ]);
};

const parseSchoolSettingsResponse = async (response: Response) => {
    const raw: unknown = await response.json();
    return rawSchoolSettingsSchema.parse(raw);
};

// The four media actions below throw rather than answer with a `FormState`,
// which is what their callers catch to keep the previous image on screen.
export const uploadSchoolCoverImageAction = async (
    schoolSlug: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipSettingsCoverImage.format({ schoolSlug }),
        formData,
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować zdjęcia szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolSlug);
    return {
        imageUrl: settings.data.imageUrl,
        uploadLimit: settings.data.mediaLimits.coverImage,
    };
};

export const deleteSchoolCoverImageAction = async (
    schoolSlug: string,
): Promise<MediaUploadLimit | undefined> => {
    const response = await api.del(
        schoolsApiPaths.membershipSettingsCoverImage.format({ schoolSlug }),
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć zdjęcia szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolSlug);
    return settings.data.mediaLimits.coverImage;
};

export const uploadSchoolLogoAction = async (
    schoolSlug: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const response = await api.postForm(
        schoolsApiPaths.membershipSettingsLogo.format({ schoolSlug }),
        formData,
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować logo szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolSlug);
    return {
        imageUrl: settings.data.logoUrl,
        uploadLimit: settings.data.mediaLimits.logo,
    };
};

export const deleteSchoolLogoAction = async (
    schoolSlug: string,
): Promise<MediaUploadLimit | undefined> => {
    const response = await api.del(
        schoolsApiPaths.membershipSettingsLogo.format({ schoolSlug }),
    );

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć logo szkoły.',
        );
    }

    const settings = await parseSchoolSettingsResponse(response);
    revalidateSchoolMediaPaths(schoolSlug);
    return settings.data.mediaLimits.logo;
};

// Rotation is its own action, not part of the settings save. Replacing
// the code is irreversible for everyone still holding the old one, so it must
// not ride along with an unrelated "Zapisz organizację" click.
export const rotateSchoolJoinCodeAction = async (
    schoolSlug: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.post(
                schoolsApiPaths.membershipSettingsJoinCodeRotate.format({
                    schoolSlug,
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
        revalidate: () => getSettingsPaths(schoolSlug),
        success: () => ({
            success: true,
            message:
                'Nowy kod dołączenia jest już aktywny. Stary przestał działać.',
        }),
        errorMessage: 'Nie udało się wygenerować nowego kodu.',
        logLabel: 'rotateSchoolJoinCodeAction',
    });

export const setSchoolJoinCodeEnabledAction = async (
    schoolSlug: string,
    enabled: boolean,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            api.patch(
                schoolsApiPaths.membershipSettings.format({ schoolSlug }),
                buildJoinCodeEnabledPayload(enabled),
            ),
        isSuccess: responseSucceeded,
        failure: async (response) => ({
            success: false,
            message: await parseApiErrorMessage(
                response,
                'Nie udało się zapisać dołączania przez kod.',
            ),
        }),
        revalidate: () => getSettingsPaths(schoolSlug),
        success: () => ({
            success: true,
            message: enabled
                ? 'Dołączanie przez kod jest włączone.'
                : 'Dołączanie przez kod jest wyłączone.',
        }),
        errorMessage: 'Nie udało się zapisać dołączania przez kod.',
        logLabel: 'setSchoolJoinCodeEnabledAction',
    });
