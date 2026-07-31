'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import {
    getFormArrayIndexes,
    getOptionalStringValue,
    getStringValue,
} from '@/lib/forms/formData';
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

const getCourseOfferVariantsInput = (
    formData: FormData,
): CourseOfferFormInput['variants'] =>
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
): CourseOfferFormInput['scopeItems'] =>
    getFormArrayIndexes(formData, 'scopeItems').map((index) => ({
        item: getStringValue(formData, `scopeItems.${index}.item`),
        answered: getStringValue(formData, `scopeItems.${index}.answered`),
        isIncluded: getStringValue(formData, `scopeItems.${index}.isIncluded`),
        note: getStringValue(formData, `scopeItems.${index}.note`),
    }));

const getCourseOfferFormInput = (
    formData: FormData,
): ValidationResult<CourseOfferFormData> => {
    const validatedFields = courseOfferFormSchema.safeParse({
        schoolSlug: getStringValue(formData, 'schoolSlug'),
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
        priceSource: getStringValue(formData, 'priceSource'),
        nextCourseStart: getStringValue(formData, 'nextCourseStart'),
        seatCapacity: getStringValue(formData, 'seatCapacity'),
        scopeItems: getCourseOfferScopeInput(formData),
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

const getPricingPaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.pricing.format({ schoolSlug }),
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
    revalidate: ({ input }) => getPricingPaths(input.schoolSlug),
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
    revalidate: ({ input }) => getPricingPaths(input.schoolSlug),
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
    schoolSlug: string,
    offerUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateCourseOfferService(schoolSlug, offerUuid),
        isSuccess: courseOfferMutationSucceeded,
        revalidate: () => getPricingPaths(schoolSlug),
        success: () => ({
            success: true,
            message: 'Oferta kursu została dezaktywowana.',
        }),
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'deactivateCourseOffer',
    });
};
