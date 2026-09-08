'use server';

import {
    createMutationAction,
    runMutationAction,
    type ValidationResult,
} from '@/lib/actions';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { getSchoolLessons } from '../../lib/api';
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
        schoolSlug: formData.get('schoolSlug'),
        vehicleUuid: formData.get('vehicleUuid') || undefined,
        brand: String(formData.get('brand') ?? ''),
        model: String(formData.get('model') ?? ''),
        year: formData.get('year'),
        registrationNumber: String(formData.get('registrationNumber') ?? ''),
        licenseCategory: formData.get('licenseCategory'),
        branchUuid: String(formData.get('branchUuid') ?? ''),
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

const getVehiclePaths = (schoolSlug: string) => [
    schoolRoutes.dashboard.format({ schoolSlug }),
    schoolRoutes.vehicles.format({ schoolSlug }),
    schoolRoutes.lessonTab.format({ schoolSlug, tab: 'nadchodzace' }),
];

const vehicleMutationSucceeded = (result: SchoolVehicleMutationResult) =>
    result.success;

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
    failure: ({ result }) =>
        getVehicleErrorState(result.error, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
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
    failure: ({ result }) =>
        getVehicleErrorState(result.error, INVALID_DATA_MESSAGE),
    invalidMessage: INVALID_DATA_MESSAGE,
    errorMessage: UNEXPECTED_ERROR_MESSAGE,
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
        errorMessage: UNEXPECTED_ERROR_MESSAGE,
        logLabel: 'deactivateSchoolVehicle',
    });
};

// Only what the deactivation dialog renders (date, time, student name to call).
// The lesson list endpoint also carries the student's email, phone and lesson
// notes, none of which belong in a fleet-management dialog, so this projects
// them away rather than forwarding the full `DrivingLesson` to the browser.
export interface VehicleUpcomingLesson {
    uuid: string;
    date: Date;
    startTime: string;
    endTime: string;
    studentName: string;
}

export type VehicleUpcomingLessonsResult =
    { success: true; lessons: VehicleUpcomingLesson[] } | { success: false };

// QA-WEB-007: the deactivation dialog named no lesson it warned about, so
// office staff had no list to work from. This asks for exactly the scheduled
// lessons booked on this vehicle instead of a vague "may need a manual fix".
export const getVehicleUpcomingLessons = async (
    schoolSlug: string,
    vehicleUuid: string,
): Promise<VehicleUpcomingLessonsResult> => {
    try {
        const { items } = await getSchoolLessons(schoolSlug, {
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
        };
    } catch (error) {
        console.error(
            '[getVehicleUpcomingLessons] Failed to load lessons for vehicle:',
            error,
        );
        return { success: false };
    }
};
