'use server';

import {
    createMutationAction,
    getApiErrorMessage,
    type ValidationResult,
} from '@/lib/actions';
import { driverZoneRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { submitEducationalMaterialService } from './api';
import {
    educationalMaterialSubmissionFormSchema,
    type EducationalMaterialSubmissionFormData,
} from './schemas';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane zgłoszenia materiału.';
const UNEXPECTED_ERROR_MESSAGE = 'Nie udało się wysłać zgłoszenia materiału.';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getStringArrayValue = (formData: FormData, name: string): string[] =>
    formData
        .getAll(name)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

const getEducationalMaterialSubmissionInput = (
    formData: FormData,
): ValidationResult<EducationalMaterialSubmissionFormData> => {
    const parsed = educationalMaterialSubmissionFormSchema.safeParse({
        title: getStringValue(formData, 'title'),
        excerpt: getStringValue(formData, 'excerpt'),
        content: getStringValue(formData, 'content'),
        authorName: getStringValue(formData, 'authorName'),
        organizationName: getStringValue(formData, 'organizationName'),
        externalUrl: getStringValue(formData, 'externalUrl'),
        city: getStringValue(formData, 'city'),
        licenseCategory: getStringValue(formData, 'licenseCategory'),
        tags: getStringArrayValue(formData, 'tags'),
    });

    if (!parsed.success) return { success: false };

    return { success: true, data: parsed.data };
};

export const submitEducationalMaterial = createMutationAction<
    EducationalMaterialSubmissionFormData,
    Awaited<ReturnType<typeof submitEducationalMaterialService>>,
    FormState
>({
    parse: getEducationalMaterialSubmissionInput,
    mutate: submitEducationalMaterialService,
    revalidate: () => [
        driverZoneRoutes.hub.format(),
        driverZoneRoutes.educationalMaterials.format(),
    ],
    success: () => ({
        success: true,
        message: 'Materiał został wysłany do weryfikacji.',
        description:
            'Po akceptacji przez administrację pojawi się w Strefie kierowcy.',
    }),
    catchError: async ({ error }) => {
        if (error instanceof Response) {
            return {
                success: false,
                message: await getApiErrorMessage(
                    error,
                    UNEXPECTED_ERROR_MESSAGE,
                ),
            };
        }

        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    },
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'submitEducationalMaterial',
});
