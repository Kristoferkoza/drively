'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    createSchoolServiceService,
    deactivateSchoolServiceService,
    updateSchoolServiceService,
} from './api';
import {
    schoolServiceFormSchema,
    type SchoolServiceFormData,
    type SchoolServiceFormInput,
} from './schemas';
import type { SchoolServiceMutationResult } from './types';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane usługi.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getOptionalStringValue = (
    formData: FormData,
    name: string,
): string | undefined => getStringValue(formData, name) || undefined;

const getStringArrayValue = (formData: FormData, name: string): string[] =>
    formData
        .getAll(name)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

const getFormArrayIndexes = (
    formData: FormData,
    fieldName: string,
): number[] => {
    const indexes = new Set<number>();
    const prefix = `${fieldName}.`;

    for (const key of formData.keys()) {
        if (!key.startsWith(prefix)) continue;

        const [index] = key.slice(prefix.length).split('.');
        const numericIndex = Number(index);

        if (!Number.isInteger(numericIndex) || numericIndex < 0) continue;

        indexes.add(numericIndex);
    }

    return [...indexes].sort((first, second) => first - second);
};

const getServiceDiscountRulesInput = (
    formData: FormData,
    fieldName: 'courseAddonDiscountRules' | 'standaloneDiscountRules',
): SchoolServiceFormInput[typeof fieldName] =>
    getFormArrayIndexes(formData, fieldName).map((index) => ({
        minQuantity: getStringValue(
            formData,
            `${fieldName}.${index}.minQuantity`,
        ),
        unitPrice: getStringValue(
            formData,
            `${fieldName}.${index}.unitPrice`,
        ),
    }));

const getServiceFormInput = (
    formData: FormData,
): ValidationResult<SchoolServiceFormData> => {
    const validatedFields = schoolServiceFormSchema.safeParse({
        schoolUuid: getStringValue(formData, 'schoolUuid'),
        serviceUuid: getOptionalStringValue(formData, 'serviceUuid'),
        name: getStringValue(formData, 'name'),
        description: getStringValue(formData, 'description'),
        serviceType: getStringValue(formData, 'serviceType'),
        fulfillmentType: getStringValue(formData, 'fulfillmentType'),
        categories: getStringArrayValue(formData, 'categories'),
        courseAddonPrice: getStringValue(formData, 'courseAddonPrice'),
        standalonePrice: getStringValue(formData, 'standalonePrice'),
        unitLabel: getStringValue(formData, 'unitLabel'),
        minQuantity: getStringValue(formData, 'minQuantity'),
        maxQuantity: getStringValue(formData, 'maxQuantity'),
        courseAddonDiscountRules: getServiceDiscountRulesInput(
            formData,
            'courseAddonDiscountRules',
        ),
        standaloneDiscountRules: getServiceDiscountRulesInput(
            formData,
            'standaloneDiscountRules',
        ),
        availableAsCourseAddon: getStringValue(
            formData,
            'availableAsCourseAddon',
        ),
        availableStandalone: getStringValue(formData, 'availableStandalone'),
        isActive: getStringValue(formData, 'isActive'),
        sortOrder: getStringValue(formData, 'sortOrder'),
    });

    if (!validatedFields.success) {
        return { success: false };
    }

    return { success: true, data: validatedFields.data };
};

const getServiceUpdateInput = (
    formData: FormData,
): ValidationResult<SchoolServiceFormData & { serviceUuid: string }> => {
    const validatedFields = getServiceFormInput(formData);
    if (!validatedFields.success || !validatedFields.data.serviceUuid) {
        return { success: false };
    }

    return {
        success: true,
        data: {
            ...validatedFields.data,
            serviceUuid: validatedFields.data.serviceUuid,
        },
    };
};

const getServicePaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.pricing.format({ schoolUuid }),
    schoolRoutes.services.format({ schoolUuid }),
    searchRoutes.schools.format(),
    searchRoutes.school.format({ schoolUuid }),
];

const schoolServiceMutationSucceeded = (result: SchoolServiceMutationResult) =>
    result.success;

const createSchoolServiceMutation = createMutationAction<
    SchoolServiceFormData,
    SchoolServiceMutationResult,
    FormState
>({
    parse: getServiceFormInput,
    mutate: createSchoolServiceService,
    isSuccess: schoolServiceMutationSucceeded,
    revalidate: ({ input }) => getServicePaths(input.schoolUuid),
    success: () => ({ success: true, message: 'Usługa została dodana.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createSchoolService',
});

const updateSchoolServiceMutation = createMutationAction<
    SchoolServiceFormData & { serviceUuid: string },
    SchoolServiceMutationResult,
    FormState
>({
    parse: getServiceUpdateInput,
    mutate: updateSchoolServiceService,
    isSuccess: schoolServiceMutationSucceeded,
    revalidate: ({ input }) => getServicePaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Usługa została zaktualizowana.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolService',
});

export const createSchoolService = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => createSchoolServiceMutation(previousState, formData);

export const updateSchoolService = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => updateSchoolServiceMutation(previousState, formData);

export const deactivateSchoolService = async (
    schoolUuid: string,
    serviceUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateSchoolServiceService(schoolUuid, serviceUuid),
        isSuccess: schoolServiceMutationSucceeded,
        revalidate: () => getServicePaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Usługa została dezaktywowana.',
        }),
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'deactivateSchoolService',
    });
};
