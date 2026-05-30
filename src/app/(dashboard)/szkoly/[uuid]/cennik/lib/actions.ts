'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import type { FormState } from '@/types/formState';

import {
    createCourseOfferService,
    deactivateCourseOfferService,
    updateCourseOfferService,
} from './api';
import {
    courseOfferFormSchema,
    type CourseOfferFormExtra,
    type CourseOfferFormInput,
} from './schemas';
import type { CourseOfferMutationResult } from './types';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane oferty kursu.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

const toNumber = (value: FormDataEntryValue | null): number => {
    if (typeof value !== 'string') return 0;
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
};

const toBoolean = (value: FormDataEntryValue | null): boolean => {
    if (typeof value !== 'string') return false;
    return ['1', 'true', 'on', 'yes'].includes(value.toLowerCase());
};

const parseExtras = (
    value: FormDataEntryValue | null,
): CourseOfferFormExtra[] => {
    if (typeof value !== 'string' || !value.trim()) return [];

    try {
        const parsed = JSON.parse(value) as CourseOfferFormExtra[];
        return Array.isArray(parsed) ? parsed : [];
    } catch {
        return [];
    }
};

const getCourseOfferFormInput = (formData: FormData) =>
    courseOfferFormSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        offerUuid: formData.get('offerUuid') || undefined,
        category: formData.get('category'),
        name: String(formData.get('name') ?? ''),
        basePrice: toNumber(formData.get('basePrice')),
        theoryHours: toNumber(formData.get('theoryHours')),
        practiceHours: toNumber(formData.get('practiceHours')),
        installmentsAvailable: toBoolean(formData.get('installmentsAvailable')),
        isActive: toBoolean(formData.get('isActive')),
        acceptsEnrollments: toBoolean(formData.get('acceptsEnrollments')),
        extras: parseExtras(formData.get('extrasJson')),
    });

const getCourseOfferUpdateInput = (
    formData: FormData,
): ValidationResult<CourseOfferFormInput & { offerUuid: string }> => {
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
    `/szkoly/${schoolUuid}`,
    `/szkoly/${schoolUuid}/cennik`,
    '/wyszukiwarka/szkoly',
];

const courseOfferMutationSucceeded = (result: CourseOfferMutationResult) =>
    result.success;

export const createCourseOffer = createMutationAction({
    parse: getCourseOfferFormInput,
    mutate: createCourseOfferService,
    isSuccess: courseOfferMutationSucceeded,
    revalidate: ({ input }) => getPricingPaths(input.schoolUuid),
    success: () => ({ success: true, message: 'Oferta kursu została dodana.' }),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createCourseOffer',
});

export const updateCourseOffer = createMutationAction({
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
