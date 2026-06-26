'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import {
    createSchoolVehicleService,
    deactivateSchoolVehicleService,
    updateSchoolVehicleService,
} from './api';
import {
    schoolVehicleFormSchema,
    type SchoolVehicleFormInput,
} from './schemas';
import type {
    SchoolVehicleFormState,
    SchoolVehicleMutationResult,
} from './types';
import { getVehicleErrorState } from './vehicle-action-errors';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane pojazdu.';
const UNEXPECTED_ERROR_MESSAGE = 'Wystąpił nieoczekiwany błąd serwera.';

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
        year: formData.get('year'),
        registrationNumber: String(formData.get('registrationNumber') ?? ''),
        licenseCategory: formData.get('licenseCategory'),
        transmission: formData.get('transmission'),
        status: formData.get('status'),
        inspectionValidUntil: toNullableDate(
            formData.get('inspectionValidUntil'),
        ),
        insuranceValidUntil: toNullableDate(
            formData.get('insuranceValidUntil'),
        ),
        serviceNotes: String(formData.get('serviceNotes') ?? ''),
    });

const getVehicleUpdateInput = (
    formData: FormData,
): ValidationResult<SchoolVehicleFormInput & { vehicleUuid: string }> => {
    const validatedFields = getVehicleFormInput(formData);
    if (!validatedFields.success || !validatedFields.data.vehicleUuid) {
        return { success: false };
    }

    return {
        success: true,
        data: {
            ...validatedFields.data,
            vehicleUuid: validatedFields.data.vehicleUuid,
        },
    };
};

const getVehiclePaths = (schoolUuid: string) => [
    schoolRoutes.dashboard.format({ schoolUuid }),
    schoolRoutes.vehicles.format({ schoolUuid }),
    schoolRoutes.lessonTab.format({ schoolUuid, tab: 'nadchodzace' }),
];

const vehicleMutationSucceeded = (result: SchoolVehicleMutationResult) =>
    result.success;

const createSchoolVehicleMutation = createMutationAction<
    SchoolVehicleFormInput,
    SchoolVehicleMutationResult,
    SchoolVehicleFormState
>({
    parse: getVehicleFormInput,
    mutate: createSchoolVehicleService,
    isSuccess: vehicleMutationSucceeded,
    revalidate: ({ input }) => getVehiclePaths(input.schoolUuid),
    success: () => ({ success: true, message: 'Pojazd został dodany.' }),
    failure: ({ result }) =>
        getVehicleErrorState(result.error, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'createSchoolVehicle',
});

const updateSchoolVehicleMutation = createMutationAction<
    SchoolVehicleFormInput & { vehicleUuid: string },
    SchoolVehicleMutationResult,
    SchoolVehicleFormState
>({
    parse: getVehicleUpdateInput,
    mutate: updateSchoolVehicleService,
    isSuccess: vehicleMutationSucceeded,
    revalidate: ({ input }) => getVehiclePaths(input.schoolUuid),
    success: () => ({
        success: true,
        message: 'Pojazd został zaktualizowany.',
    }),
    failure: ({ result }) =>
        getVehicleErrorState(result.error, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
    logLabel: 'updateSchoolVehicle',
});

export const createSchoolVehicle = async (
    previousState: SchoolVehicleFormState,
    formData: FormData,
): Promise<SchoolVehicleFormState> =>
    createSchoolVehicleMutation(previousState, formData);

export const updateSchoolVehicle = async (
    previousState: SchoolVehicleFormState,
    formData: FormData,
): Promise<SchoolVehicleFormState> =>
    updateSchoolVehicleMutation(previousState, formData);

export const deactivateSchoolVehicle = async (
    schoolUuid: string,
    vehicleUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateSchoolVehicleService(schoolUuid, vehicleUuid),
        isSuccess: vehicleMutationSucceeded,
        revalidate: () => getVehiclePaths(schoolUuid),
        success: () => ({
            success: true,
            message: 'Pojazd został wycofany z floty.',
        }),
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'deactivateSchoolVehicle',
    });
};
