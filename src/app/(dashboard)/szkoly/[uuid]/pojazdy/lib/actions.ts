'use server';

import { revalidatePath } from 'next/cache';

import type { FormState } from '@/types/formState';

import { schoolVehicleFormSchema } from './schemas';
import {
    createSchoolVehicleService,
    deactivateSchoolVehicleService,
    updateSchoolVehicleService,
} from './service';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane pojazdu.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

const toNumber = (value: FormDataEntryValue | null): number => {
    if (typeof value !== 'string') return 0;
    const parsed = Number(value.replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : 0;
};

const toNullableDate = (value: FormDataEntryValue | null): string | null => {
    if (typeof value !== 'string') return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
};

const getVehicleFormInput = (formData: FormData) =>
    schoolVehicleFormSchema.safeParse({
        schoolUuid: formData.get('schoolUuid'),
        vehicleUuid: formData.get('vehicleUuid') || undefined,
        brand: String(formData.get('brand') ?? ''),
        model: String(formData.get('model') ?? ''),
        year: toNumber(formData.get('year')),
        registrationNumber: String(formData.get('registrationNumber') ?? ''),
        licenseCategory: formData.get('licenseCategory'),
        transmission: formData.get('transmission'),
        status: formData.get('status'),
        inspectionValidUntil: toNullableDate(formData.get('inspectionValidUntil')),
        insuranceValidUntil: toNullableDate(formData.get('insuranceValidUntil')),
        serviceNotes: String(formData.get('serviceNotes') ?? ''),
    });

const revalidateVehiclePaths = (schoolUuid: string) => {
    revalidatePath(`/szkoly/${schoolUuid}`);
    revalidatePath(`/szkoly/${schoolUuid}/pojazdy`);
    revalidatePath(`/szkoly/${schoolUuid}/lekcje/nadchodzace`);
};

export const createSchoolVehicle = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getVehicleFormInput(formData);
    if (!validatedFields.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await createSchoolVehicleService(validatedFields.data);
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidateVehiclePaths(validatedFields.data.schoolUuid);
    return { success: true, message: 'Pojazd został dodany.' };
};

export const updateSchoolVehicle = async (
    _prev: FormState,
    formData: FormData,
): Promise<FormState> => {
    const validatedFields = getVehicleFormInput(formData);
    if (!validatedFields.success || !validatedFields.data.vehicleUuid) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    const result = await updateSchoolVehicleService({
        ...validatedFields.data,
        vehicleUuid: validatedFields.data.vehicleUuid,
    });
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidateVehiclePaths(validatedFields.data.schoolUuid);
    return { success: true, message: 'Pojazd został zaktualizowany.' };
};

export const deactivateSchoolVehicle = async (
    schoolUuid: string,
    vehicleUuid: string,
): Promise<FormState> => {
    const result = await deactivateSchoolVehicleService(schoolUuid, vehicleUuid);
    if (!result.success) {
        return { success: false, message: UNEXPECTED_ERROR_MESSAGE };
    }

    revalidateVehiclePaths(schoolUuid);
    return { success: true, message: 'Pojazd został wycofany z floty.' };
};
