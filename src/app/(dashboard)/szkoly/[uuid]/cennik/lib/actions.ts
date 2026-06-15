'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    createCourseOfferService,
    deactivateCourseOfferService,
    updateCourseOfferService,
} from './api';
import {
    courseOfferFormSchema,
    type CourseOfferFormData,
    type CourseOfferFormInput,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane oferty kursu.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

const getOptionalStringValue = (
    formData: FormData,
    name: string,
): string | undefined => getStringValue(formData, name) || undefined;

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

const getCourseOfferVariantsInput = (
    formData: FormData,
): CourseOfferFormInput['variants'] =>
    getFormArrayIndexes(formData, 'variants').map((index) => ({
        uuid: getOptionalStringValue(formData, `variants.${index}.uuid`),
        variantType: getStringValue(formData, `variants.${index}.variantType`),
        name: getStringValue(formData, `variants.${index}.name`),
        description: getStringValue(
            formData,
            `variants.${index}.description`,
        ),
        price: getStringValue(formData, `variants.${index}.price`),
        theoryHours: getStringValue(formData, `variants.${index}.theoryHours`),
        practiceHours: getStringValue(
            formData,
            `variants.${index}.practiceHours`,
        ),
        sortOrder: getStringValue(formData, `variants.${index}.sortOrder`),
        isDefault: getStringValue(formData, `variants.${index}.isDefault`),
        isActive: getStringValue(formData, `variants.${index}.isActive`),
        acceptsEnrollments: getStringValue(
            formData,
            `variants.${index}.acceptsEnrollments`,
        ),
    }));

const getCourseOfferExtraDiscountRulesInput = (
    formData: FormData,
    extraIndex: number,
): NonNullable<CourseOfferFormInput['extras']>[number]['discountRules'] =>
    getFormArrayIndexes(formData, `extras.${extraIndex}.discountRules`).map(
        (ruleIndex) => ({
            minQuantity: getStringValue(
                formData,
                `extras.${extraIndex}.discountRules.${ruleIndex}.minQuantity`,
            ),
            unitPrice: getStringValue(
                formData,
                `extras.${extraIndex}.discountRules.${ruleIndex}.unitPrice`,
            ),
        }),
    );

const getCourseOfferExtrasInput = (
    formData: FormData,
): CourseOfferFormInput['extras'] =>
    getFormArrayIndexes(formData, 'extras').map((index) => ({
        uuid: getOptionalStringValue(formData, `extras.${index}.uuid`),
        name: getStringValue(formData, `extras.${index}.name`),
        description: getStringValue(formData, `extras.${index}.description`),
        price: getStringValue(formData, `extras.${index}.price`),
        unitLabel: getStringValue(formData, `extras.${index}.unitLabel`),
        minQuantity: getStringValue(formData, `extras.${index}.minQuantity`),
        maxQuantity: getStringValue(formData, `extras.${index}.maxQuantity`),
        discountRules: getCourseOfferExtraDiscountRulesInput(formData, index),
        isActive: getStringValue(formData, `extras.${index}.isActive`),
    }));

const getCourseOfferFormInput = (
    formData: FormData,
): ValidationResult<CourseOfferFormData> => {
    const validatedFields = courseOfferFormSchema.safeParse({
        schoolUuid: getStringValue(formData, 'schoolUuid'),
        offerUuid: getOptionalStringValue(formData, 'offerUuid'),
        category: getStringValue(formData, 'category'),
        name: getStringValue(formData, 'name'),
        basePrice: getStringValue(formData, 'basePrice'),
        theoryHours: getStringValue(formData, 'theoryHours'),
        practiceHours: getStringValue(formData, 'practiceHours'),
        installmentsAvailable: getStringValue(
            formData,
            'installmentsAvailable',
        ),
        isActive: getStringValue(formData, 'isActive'),
        acceptsEnrollments: getStringValue(formData, 'acceptsEnrollments'),
        variants: getCourseOfferVariantsInput(formData),
        extras: getCourseOfferExtrasInput(formData),
    });

    if (!validatedFields.success) {
        return { success: false };
    }

    return { success: true, data: validatedFields.data };
};

const getCourseOfferUpdateInput = (
    formData: FormData,
): ValidationResult<CourseOfferFormData & { offerUuid: string }> => {
    const validatedFields = getCourseOfferFormInput(formData);
    if (!validatedFields.success || !validatedFields.data.offerUuid) {
        return { success: false };
    }

    return {
        success: true,
        data: {
            ...validatedFields.data,
            offerUuid: validatedFields.data.offerUuid,
        },
    };
};

const getPricingPaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.pricing.format({ schoolUuid }),
    searchRoutes.schools.format(),
];

const courseOfferMutationSucceeded = (result: CourseOfferMutationResult) =>
    result.success;

const createCourseOfferMutation = createMutationAction<
    CourseOfferFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: getCourseOfferFormInput,
    mutate: createCourseOfferService,
    isSuccess: courseOfferMutationSucceeded,
    revalidate: ({ input }) => getPricingPaths(input.schoolUuid),
    success: () => ({ success: true, message: 'Oferta kursu została dodana.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createCourseOffer',
});

const updateCourseOfferMutation = createMutationAction<
    CourseOfferFormData & { offerUuid: string },
    CourseOfferMutationResult,
    FormState
>({
    parse: getCourseOfferUpdateInput,
    mutate: updateCourseOfferService,
    isSuccess: courseOfferMutationSucceeded,
    revalidate: ({ input }) => getPricingPaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Oferta kursu została zaktualizowana.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateCourseOffer',
});

export const createCourseOffer = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => createCourseOfferMutation(previousState, formData);

export const updateCourseOffer = async (
    previousState: FormState,
    formData: FormData,
): Promise<FormState> => updateCourseOfferMutation(previousState, formData);

export const deactivateCourseOffer = async (
    schoolUuid: string,
    offerUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateCourseOfferService(schoolUuid, offerUuid),
        isSuccess: courseOfferMutationSucceeded,
        revalidate: () => getPricingPaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Oferta kursu została dezaktywowana.',
        }),
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'deactivateCourseOffer',
    });
};
