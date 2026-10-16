'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { getStringValue } from '@/lib/forms/form-data';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { getSchoolLessons } from '../../lib/api/school';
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
    VehicleUpcomingLessonsResult,
} from './types';
import { getVehicleErrorState } from './vehicle-action-errors';

const INVALID_DATA_MESSAGE = 'Nieprawidłowe dane pojazdu.';

const toNullableDate = (value: FormDataEntryValue | null): string | null => {
    if (typeof value !== 'string') return null;
    const normalized = value.trim();
    return normalized.length > 0 ? normalized : null;
};

const getVehicleFormInput = (formData: FormData) =>
    schoolVehicleFormSchema.safeParse({
        schoolSlug: formData.get('schoolSlug'),
        vehicleUuid: formData.get('vehicleUuid') || undefined,
        brand: getStringValue(formData, 'brand'),
        model: getStringValue(formData, 'model'),
        year: formData.get('year'),
        registrationNumber: getStringValue(formData, 'registrationNumber'),
        licenseCategory: formData.get('licenseCategory'),
        branchUuid: getStringValue(formData, 'branchUuid'),
        transmission: formData.get('transmission'),
        status: formData.get('status'),
        inspectionValidUntil: toNullableDate(
            formData.get('inspectionValidUntil'),
        ),
        insuranceValidUntil: toNullableDate(
            formData.get('insuranceValidUntil'),
        ),
        autocascoValidUntil: toNullableDate(
            formData.get('autocascoValidUntil'),
        ),
        serviceNotes: getStringValue(formData, 'serviceNotes'),
        expectedUpdatedAt:
            getStringValue(formData, 'expectedUpdatedAt') || undefined,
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

const getVehiclePaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.vehicles.format({ schoolSlug }),
    schoolRoutes.lessonTab.format({ schoolSlug, tab: 'nadchodzace' }),
];

const vehicleMutationSucceeded = (result: SchoolVehicleMutationResult) =>
    Boolean(result.vehicle);

export const createSchoolVehicle = createMutationAction<
    SchoolVehicleFormInput,
    SchoolVehicleMutationResult,
    SchoolVehicleFormState
>({
    parse: getVehicleFormInput,
    mutate: createSchoolVehicleService,
    isSuccess: vehicleMutationSucceeded,
    revalidate: ({ input }) => getVehiclePaths(input.schoolSlug),
    success: () => ({ success: true, message: 'Pojazd został dodany.' }),
    failure: ({ result }) => getVehicleErrorState(result, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'createSchoolVehicle',
});

export const updateSchoolVehicle = createMutationAction<
    SchoolVehicleFormInput & { vehicleUuid: string },
    SchoolVehicleMutationResult,
    SchoolVehicleFormState
>({
    parse: getVehicleUpdateInput,
    mutate: updateSchoolVehicleService,
    isSuccess: vehicleMutationSucceeded,
    revalidate: ({ input }) => getVehiclePaths(input.schoolSlug),
    success: () => ({
        success: true,
        message: 'Pojazd został zaktualizowany.',
    }),
    failure: ({ result }) => getVehicleErrorState(result, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_SERVER_ERROR,
    logLabel: 'updateSchoolVehicle',
});

export const deactivateSchoolVehicle = async (
    schoolSlug: string,
    vehicleUuid: string,
): Promise<FormState> => {
    return runMutationAction({
        mutate: () => deactivateSchoolVehicleService(schoolSlug, vehicleUuid),
        isSuccess: vehicleMutationSucceeded,
        revalidate: () => getVehiclePaths(schoolSlug),
        success: () => ({
            success: true,
            message: 'Pojazd został wycofany z floty.',
        }),
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel: 'deactivateSchoolVehicle',
    });
};

// The deactivation dialog named no lesson it warned about, so
// office staff had no list to work from. This asks for exactly the scheduled
// lessons booked on this vehicle instead of a vague "may need a manual fix".
export const getVehicleUpcomingLessons = async (
    schoolSlug: string,
    vehicleUuid: string,
): Promise<VehicleUpcomingLessonsResult> => {
    try {
        const { items, totalCount } = await getSchoolLessons(schoolSlug, {
            status: 'SCHEDULED',
            vehicleUuid,
            limit: 100,
        });
        return {
            success: true,
            lessons: items.map(
                ({ uuid, date, startTime, endTime, studentName }) => ({
                    uuid,
                    date,
                    startTime,
                    endTime,
                    studentName,
                }),
            ),
            totalCount,
        };
    } catch (error) {
        console.error(
            '[getVehicleUpcomingLessons] Failed to load lessons for vehicle:',
            error,
        );
        return { success: false };
    }
};
