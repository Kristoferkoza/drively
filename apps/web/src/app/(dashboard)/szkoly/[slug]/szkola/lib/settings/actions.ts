'use server';

import {
    createMutationAction,
    responseSucceeded,
    revalidatePaths,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { parseApiErrorMessage, throwApiErrorResponse } from '@/lib/api-errors';
import type {
    MediaUploadLimit,
    MediaUploadResult,
} from '@/lib/media-upload-limits';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import type { FormState } from '@/types/form-state';

import {
    buildJoinCodeEnabledPayload,
    parseSchoolDataUpdate,
    parseSchoolOrganizationUpdate,
    parseSchoolPreferencesUpdate,
    type SchoolSettingsUpdate,
} from './payload';
import { rawSchoolSettingsSchema } from './schemas';

const getSettingsPaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.schoolData.format({ schoolSlug }),
    schoolRoutes.schoolOrganization.format({ schoolSlug }),
    schoolRoutes.schoolPreferences.format({ schoolSlug }),
];

const SETTINGS_SAVE_ERROR_MESSAGE = 'Nie udało się zapisać ustawień szkoły.';

const saveSchoolSettings = (
    parse: (formData: FormData) => ValidationResult<SchoolSettingsUpdate>,
    logLabel: string,
) =>
    createMutationAction({
        parse,
        mutate: ({ schoolSlug, expectedUpdatedAt, changes }) =>
            api.patch(
                schoolsApiPaths.membershipSettings.format({ schoolSlug }),
                { ...changes, expectedUpdatedAt },
            ),
        isSuccess: responseSucceeded,
        failure: async ({ result }) => ({
            success: false,
            message: await parseApiErrorMessage(
                result,
                SETTINGS_SAVE_ERROR_MESSAGE,
            ),
        }),
        revalidate: ({ input }) => getSettingsPaths(input.schoolSlug),
        success: () => ({
            success: true,
            message: 'Ustawienia szkoły zostały zapisane.',
        }),
        errorMessage: SETTINGS_SAVE_ERROR_MESSAGE,
        logLabel,
    });

export const updateSchoolDataAction = async (
    prev: FormState,
    formData: FormData,
): Promise<FormState> =>
    saveSchoolSettings(parseSchoolDataUpdate, 'updateSchoolDataAction')(
        prev,
        formData,
    );

export const updateSchoolOrganizationAction = async (
    prev: FormState,
    formData: FormData,
): Promise<FormState> =>
    saveSchoolSettings(
        parseSchoolOrganizationUpdate,
        'updateSchoolOrganizationAction',
    )(prev, formData);

export const updateSchoolPreferencesAction = async (
    prev: FormState,
    formData: FormData,
): Promise<FormState> =>
    saveSchoolSettings(
        parseSchoolPreferencesUpdate,
        'updateSchoolPreferencesAction',
    )(prev, formData);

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

const sendSchoolMediaRequest = async (
    schoolSlug: string,
    request: () => Promise<Response>,
    failureMessage: string,
) => {
    const response = await request();
    if (!response.ok) await throwApiErrorResponse(response, failureMessage);

    const raw: unknown = await response.json();
    const settings = rawSchoolSettingsSchema.parse(raw);
    revalidateSchoolMediaPaths(schoolSlug);
    return settings.data;
};

// The four media actions below throw rather than answer with a `FormState`,
// which is what their callers catch to keep the previous image on screen.
export const uploadSchoolCoverImageAction = async (
    schoolSlug: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const settings = await sendSchoolMediaRequest(
        schoolSlug,
        () =>
            api.postForm(
                schoolsApiPaths.membershipSettingsCoverImage.format({
                    schoolSlug,
                }),
                formData,
            ),
        'Nie udało się zaktualizować zdjęcia szkoły.',
    );
    return {
        imageUrl: settings.imageUrl,
        uploadLimit: settings.mediaLimits.coverImage,
    };
};

export const deleteSchoolCoverImageAction = async (
    schoolSlug: string,
): Promise<MediaUploadLimit | undefined> => {
    const settings = await sendSchoolMediaRequest(
        schoolSlug,
        () =>
            api.del(
                schoolsApiPaths.membershipSettingsCoverImage.format({
                    schoolSlug,
                }),
            ),
        'Nie udało się usunąć zdjęcia szkoły.',
    );
    return settings.mediaLimits.coverImage;
};

export const uploadSchoolLogoAction = async (
    schoolSlug: string,
    formData: FormData,
): Promise<MediaUploadResult> => {
    const settings = await sendSchoolMediaRequest(
        schoolSlug,
        () =>
            api.postForm(
                schoolsApiPaths.membershipSettingsLogo.format({ schoolSlug }),
                formData,
            ),
        'Nie udało się zaktualizować logo szkoły.',
    );
    return {
        imageUrl: settings.logoUrl,
        uploadLimit: settings.mediaLimits.logo,
    };
};

export const deleteSchoolLogoAction = async (
    schoolSlug: string,
): Promise<MediaUploadLimit | undefined> => {
    const settings = await sendSchoolMediaRequest(
        schoolSlug,
        () =>
            api.del(
                schoolsApiPaths.membershipSettingsLogo.format({ schoolSlug }),
            ),
        'Nie udało się usunąć logo szkoły.',
    );
    return settings.mediaLimits.logo;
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
