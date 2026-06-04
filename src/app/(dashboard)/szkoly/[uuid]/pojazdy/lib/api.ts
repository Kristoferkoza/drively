import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    schoolVehicleSchema,
    schoolVehiclesSchema,
    type SchoolVehicle,
    type SchoolVehicleFormInput,
} from './schemas';
import type { SchoolVehicleMutationResult } from './types';

const toPayload = (input: SchoolVehicleFormInput) => ({
    brand: input.brand,
    model: input.model,
    year: input.year,
    registrationNumber: input.registrationNumber,
    licenseCategory: input.licenseCategory,
    transmission: input.transmission,
    status: input.status,
    inspectionValidUntil: input.inspectionValidUntil || null,
    insuranceValidUntil: input.insuranceValidUntil || null,
    serviceNotes: input.serviceNotes,
});

export const getSchoolVehicles = async (
    schoolUuid: string,
): Promise<SchoolVehicle[]> => {
    const response = await api.get(
        schoolsApiPaths.membershipVehicles.format({ schoolUuid }),
    );
    if (response.status === 403 || response.status === 404) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_VEHICLES_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolVehiclesSchema.parse(raw);
};

export const createSchoolVehicleService = async (
    input: SchoolVehicleFormInput,
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipVehicles.format({
            schoolUuid: input.schoolUuid,
        }),
        toPayload(input),
    );
    const vehicle = response.ok
        ? schoolVehicleSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, vehicle };
};

export const updateSchoolVehicleService = async (
    input: SchoolVehicleFormInput & { vehicleUuid: string },
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipVehicle.format({
            schoolUuid: input.schoolUuid,
            vehicleUuid: input.vehicleUuid,
        }),
        toPayload(input),
    );
    const vehicle = response.ok
        ? schoolVehicleSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, vehicle };
};

export const deactivateSchoolVehicleService = async (
    schoolUuid: string,
    vehicleUuid: string,
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipVehicleDeactivate.format({
            schoolUuid,
            vehicleUuid,
        }),
    );
    const vehicle = response.ok
        ? schoolVehicleSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, vehicle };
};
