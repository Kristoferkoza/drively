'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import {
    getFormArrayIndexes,
    getOptionalStringValue,
    getStringArrayValue,
    getStringValue,
} from '@/lib/forms/form-data';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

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

const getServiceDiscountRulesInput = (
    formData: FormData,
    fieldName: 'courseAddonDiscountRules' | 'standaloneDiscountRules',
): SchoolServiceFormInput[typeof fieldName] =>
    getFormArrayIndexes(formData, fieldName).map((index) => ({
        minQuantity: getStringValue(
            formData,
            `${fieldName}.${index}.minQuantity`,
        ),
        unitPrice: getStringValue(formData, `${fieldName}.${index}.unitPrice`),
    }));

const getServiceFormInput = (
    formData: FormData,
): ValidationResult<SchoolServiceFormData> => {
    const validatedFields = schoolServiceFormSchema.safeParse({
        schoolSlug: getStringValue(formData, 'schoolSlug'),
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
        expectedUpdatedAt: getOptionalStringValue(
            formData,
            'expectedUpdatedAt',
        ),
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

const getServicePaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.pricing.format({ schoolSlug }),
    schoolRoutes.services.format({ schoolSlug }),
    // The search area still addresses a school by uuid, which panel routes no
    // longer carry. Only the list is revalidated by path; the
    // school's own search page reads behind auth, so it is dynamic anyway.
    searchRoutes.schools.format(),
];

const schoolServiceMutationSucceeded = (result: SchoolServiceMutationResult) =>
    Boolean(result.service);

const schoolServiceRefused = (
    result: SchoolServiceMutationResult,
): FormState => ({
    success: false,
    message: result.errorMessage ?? UNEXPECTED_SERVER_ERROR,
});

export const createSchoolService = createMutationAction<
    SchoolServiceFormData,
    SchoolServiceMutationResult,
    FormState
>({
    parse: getServiceFormInput,
    mutate: createSchoolServiceService,
    isSuccess: schoolServiceMutationSucceeded,
    failure: ({ result }) => schoolServiceRefused(result),
    revalidate: ({ input }) => getServicePaths(input.schoolSlug),
    success: () => ({ success: true, message: 'Usługa została dodana.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'createSchoolService',
});

export const updateSchoolService = createMutationAction<
    SchoolServiceFormData & { serviceUuid: string },
    SchoolServiceMutationResult,
    FormState
>({
    parse: getServiceUpdateInput,
    mutate: updateSchoolServiceService,
    isSuccess: schoolServiceMutationSucceeded,
    failure: ({ result }) => schoolServiceRefused(result),
    revalidate: ({ input }) => getServicePaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Usługa została zaktualizowana.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateSchoolService',
});

export const deactivateSchoolService = async (
    schoolSlug: string,
    serviceUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateSchoolServiceService(schoolSlug, serviceUuid),
        isSuccess: schoolServiceMutationSucceeded,
        failure: schoolServiceRefused,
        revalidate: () => getServicePaths(schoolSlug),
        success: () => ({
            success: true,
            message:
                'Usługa dezaktywowana. Nie jest już dostępna dla nowych zamówień.',
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deactivateSchoolService',
    });
};
