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
import { toValidationResult } from '@/lib/forms/to-validation-result';
import { schoolRoutes, searchRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import {
    createCourseOfferService,
    deactivateCourseOfferService,
    deleteCourseOfferVariantService,
    saveCourseOfferVariantService,
    updateCourseOfferFlagsService,
    updateCourseOfferService,
    updateCourseOfferVerificationService,
} from './api';
import {
    courseOfferFlagsFormSchema,
    courseOfferFormSchema,
    courseOfferVariantFormSchema,
    courseOfferVerificationFormSchema,
    type CourseOfferFlagsFormData,
    type CourseOfferFormData,
    type CourseOfferVariantFormData,
    type CourseOfferVerificationFormData,
    type CourseOfferVerificationFormInput,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane oferty kursu.';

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
            expectedUpdatedAt: getOptionalStringValue(
                formData,
                'expectedUpdatedAt',
            ),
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

// What every write on an existing offer shares: its refusal, the paths it touches and its fallbacks.
const offerWriteOptions = {
    isSuccess: courseOfferMutationSucceeded,
    failure: ({ result }: { result: CourseOfferMutationResult }) =>
        courseOfferRefused(result),
    revalidate: ({
        input,
    }: {
        input: { schoolSlug: string; offerUuid: string };
    }) => getPricingPaths(input.schoolSlug, input.offerUuid),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
};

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
    ...offerWriteOptions,
    success: () => ({
        success: true,
        message: 'Oferta kursu została zaktualizowana.',
    }),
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
    ...offerWriteOptions,
    success: () => ({
        success: true,
        message: 'Zapisano ustawienia sprzedaży.',
    }),
    logLabel: 'updateCourseOfferFlags',
});

export const saveCourseOfferVariant = createMutationAction<
    CourseOfferVariantFormData,
    CourseOfferMutationResult,
    FormState
>({
    parse: (formData) =>
        toValidationResult(
            courseOfferVariantFormSchema.safeParse({
                ...offerPageFormFields(formData),
                uuid: getOptionalStringValue(formData, 'uuid'),
                variantType: getStringValue(formData, 'variantType'),
                name: getStringValue(formData, 'name'),
                description: getStringValue(formData, 'description'),
                price: getStringValue(formData, 'price'),
                theoryHours: getStringValue(formData, 'theoryHours'),
                practiceHours: getStringValue(formData, 'practiceHours'),
                sortOrder: getStringValue(formData, 'sortOrder'),
                isDefault: getStringValue(formData, 'isDefault'),
                isActive: getStringValue(formData, 'isActive'),
                acceptsEnrollments: getStringValue(
                    formData,
                    'acceptsEnrollments',
                ),
                expectedUpdatedAt: getOptionalStringValue(
                    formData,
                    'expectedUpdatedAt',
                ),
            }),
        ),
    mutate: saveCourseOfferVariantService,
    ...offerWriteOptions,
    success: () => ({ success: true, message: 'Zapisano wariant kursu.' }),
    logLabel: 'saveCourseOfferVariant',
});

export const deleteCourseOfferVariant = async (
    schoolSlug: string,
    offerUuid: string,
    variantUuid: string,
): Promise<FormState> =>
    runMutationAction({
        mutate: () =>
            deleteCourseOfferVariantService(schoolSlug, offerUuid, variantUuid),
        isSuccess: (result) => Boolean(result.variant),
        failure: (result) => ({
            success: false,
            message: result.errorMessage ?? UNEXPECTED_SERVER_ERROR,
        }),
        revalidate: () => getPricingPaths(schoolSlug, offerUuid),
        success: () => ({ success: true, message: 'Usunięto wariant kursu.' }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deleteCourseOfferVariant',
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
                expectedUpdatedAt: getOptionalStringValue(
                    formData,
                    'expectedUpdatedAt',
                ),
            }),
        ),
    mutate: updateCourseOfferVerificationService,
    ...offerWriteOptions,
    success: () => ({ success: true, message: 'Zapisano weryfikację ceny.' }),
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
            message:
                'Oferta dezaktywowana. Nie jest już dostępna dla nowych zapisów.',
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deactivateCourseOffer',
    });
};
