'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import { courseOfferFormSchema, type CourseOfferFormExtra } from './schemas';
import {
    createCourseOfferService,
    deactivateCourseOfferService,
    updateCourseOfferService,
} from './service';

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

const parseExtras = (value: FormDataEntryValue | null): CourseOfferFormExtra[] => {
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

const revalidatePricingPaths = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/cennik`);
    revalidatePath('/wyszukiwarka/szkoly');
};

export const createCourseOffer = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getCourseOfferFormInput(formData);
    if (!validatedFields.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await createCourseOfferService(validatedFields.data);
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePricingPaths(validatedFields.data.schoolUuid);
    return { success: true, message: 'Oferta kursu została dodana.' };
};

export const updateCourseOffer = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getCourseOfferFormInput(formData);
    if (!validatedFields.success || !validatedFields.data.offerUuid) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await updateCourseOfferService({
        ...validatedFields.data,
        offerUuid: validatedFields.data.offerUuid,
    });
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePricingPaths(validatedFields.data.schoolUuid);
    return { success: true, message: 'Oferta kursu została zaktualizowana.' };
};

export const deactivateCourseOffer = async (
    schoolUuid: string,
    offerUuid: string,
): Promise<FormState> => {
    const result = await deactivateCourseOfferService(schoolUuid, offerUuid);
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidatePricingPaths(schoolUuid);
    return { success: true, message: 'Oferta kursu została dezaktywowana.' };
};
