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
    getStringValue,
} from '@/lib/forms/form-data';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    createCourseOfferService,
    deactivateCourseOfferService,
    updateCourseOfferFlagsService,
    updateCourseOfferService,
    updateCourseOfferVariantsService,
    updateCourseOfferVerificationService,
} from './api';
import {
    courseOfferFlagsFormSchema,
    courseOfferFormSchema,
    courseOfferVariantsFormSchema,
    courseOfferVerificationFormSchema,
    type CourseOfferFlagsFormData,
    type CourseOfferFormData,
    type CourseOfferVariantsFormData,
    type CourseOfferVariantsFormInput,
    type CourseOfferVerificationFormData,
    type CourseOfferVerificationFormInput,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane oferty kursu.';

const toValidationResult = <T>(
    parsed: { success: true; data: T } | { success: false },
): ValidationResult<T> =>
    parsed.success ? { success: true, data: parsed.data } : { success: false };

const getCourseOfferVariantsInput = (
    formData: FormData,
): CourseOfferVariantsFormInput['variants'] =>
    getFormArrayIndexes(formData, 'variants').map((index) => ({
        uuid: getOptionalStringValue(formData, `variants.${index}.uuid`),
        variantType: getStringValue(formData, `variants.${index}.variantType`),
        name: getStringValue(formData, `variants.${index}.name`),
        description: getStringValue(formData, `variants.${index}.description`),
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

const getCourseOfferScopeInput = (
    formData: FormData,
): CourseOfferVerificationFormInput['scopeItems'] =>
    getFormArrayIndexes(formData, 'scopeItems').map((index) => ({
        item: getStringValue(formData, `scopeItems.${index}.item`),
        answered: getStringValue(formData, `scopeItems.${index}.answered`),
        isIncluded: getStringValue(formData, `scopeItems.${index}.isIncluded`),
        note: getStringValue(formData, `scopeItems.${index}.note`),
    }));

const getCourseOfferFormInput = (
    formData: FormData,
): ValidationResult<CourseOfferFormData> =>
    toValidationResult(
        courseOfferFormSchema.safeParse({
            schoolSlug: getStringValue(formData, 'schoolSlug'),
            offerUuid: getOptionalStringValue(formData, 'offerUuid'),
            category: getStringValue(formData, 'category'),
            name: getStringValue(formData, 'name'),
            basePrice: getStringValue(formData, 'basePrice'),
            theoryHours: getStringValue(formData, 'theoryHours'),
            practiceHours: getStringValue(formData, 'practiceHours'),
            seatCapacity: getStringValue(formData, 'seatCapacity'),
        }),
    );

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

const offerPageFormFields = (formData: FormData) => ({
    schoolSlug: getStringValue(formData, 'schoolSlug'),
    offerUuid: getStringValue(formData, 'offerUuid'),
});

const getPricingPaths = (schoolSlug: string, offerUuid?: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.pricing.format({ schoolSlug }),
    ...(offerUuid
        ? [schoolRoutes.pricingOffer.format({ schoolSlug, offerUuid })]
        : []),
    searchRoutes.schools.format(),
];

const courseOfferMutationSucceeded = (result: CourseOfferMutationResult) =>
    Boolean(result.offer);

const courseOfferRefused = (result: CourseOfferMutationResult): FormState => ({
    success: false,
    message: result.errorMessage ?? UNEXPECTED_SERVER_ERROR,
});

export const createCourseOffer = createMutationAction<
    CourseOfferFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: getCourseOfferFormInput,
    mutate: createCourseOfferService,
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }) => courseOfferRefused(result),
    revalidate: ({ input }) => getPricingPaths(input.schoolSlug),
    success: () => ({
        success: true,
        message:
            'Oferta kursu została dodana. Warianty i weryfikację ceny uzupełnisz na stronie oferty.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'createCourseOffer',
});

export const updateCourseOffer = createMutationAction<
    CourseOfferFormData & { offerUuid: string },
    CourseOfferMutationResult,
    FormState
>({
    parse: getCourseOfferUpdateInput,
    mutate: updateCourseOfferService,
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }) => courseOfferRefused(result),
    revalidate: ({ input }) =>
        getPricingPaths(input.schoolSlug, input.offerUuid),
    success: () => ({
        success: true,
        message: 'Oferta kursu została zaktualizowana.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateCourseOffer',
});

export const updateCourseOfferFlags = createMutationAction<
    CourseOfferFlagsFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: (formData) =>
        toValidationResult(
            courseOfferFlagsFormSchema.safeParse({
                ...offerPageFormFields(formData),
                installmentsAvailable: getStringValue(
                    formData,
                    'installmentsAvailable',
                ),
                isActive: getStringValue(formData, 'isActive'),
                acceptsEnrollments: getStringValue(
                    formData,
                    'acceptsEnrollments',
                ),
            }),
        ),
    mutate: updateCourseOfferFlagsService,
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }) => courseOfferRefused(result),
    revalidate: ({ input }) =>
        getPricingPaths(input.schoolSlug, input.offerUuid),
    success: () => ({
        success: true,
        message: 'Zapisano ustawienia sprzedaży.',
    }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateCourseOfferFlags',
});

export const updateCourseOfferVariants = createMutationAction<
    CourseOfferVariantsFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: (formData) =>
        toValidationResult(
            courseOfferVariantsFormSchema.safeParse({
                ...offerPageFormFields(formData),
                variants: getCourseOfferVariantsInput(formData),
            }),
        ),
    mutate: updateCourseOfferVariantsService,
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }) => courseOfferRefused(result),
    revalidate: ({ input }) =>
        getPricingPaths(input.schoolSlug, input.offerUuid),
    success: () => ({ success: true, message: 'Zapisano warianty kursu.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateCourseOfferVariants',
});

export const updateCourseOfferVerification = createMutationAction<
    CourseOfferVerificationFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: (formData) =>
        toValidationResult(
            courseOfferVerificationFormSchema.safeParse({
                ...offerPageFormFields(formData),
                priceSource: getStringValue(formData, 'priceSource'),
                nextCourseStart: getStringValue(formData, 'nextCourseStart'),
                scopeItems: getCourseOfferScopeInput(formData),
            }),
        ),
    mutate: updateCourseOfferVerificationService,
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }) => courseOfferRefused(result),
    revalidate: ({ input }) =>
        getPricingPaths(input.schoolSlug, input.offerUuid),
    success: () => ({ success: true, message: 'Zapisano weryfikację ceny.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateCourseOfferVerification',
});

export const deactivateCourseOffer = async (
    schoolSlug: string,
    offerUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateCourseOfferService(schoolSlug, offerUuid),
        isSuccess: courseOfferMutationSucceeded,
        failure: courseOfferRefused,
        revalidate: () => getPricingPaths(schoolSlug, offerUuid),
        success: () => ({
            success: true,
            message: 'Oferta kursu została dezaktywowana.',
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deactivateCourseOffer',
    });
};
