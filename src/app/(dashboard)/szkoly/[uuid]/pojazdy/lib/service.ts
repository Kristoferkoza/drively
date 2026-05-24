import 'server-only';

import { api } from '@/server';

import {
    schoolVehicleSchema,
    schoolVehiclesSchema,
    type SchoolVehicle,
    type SchoolVehicleFormInput,
} from './schemas';

interface SchoolVehicleServiceResult {
    success: boolean;
    status: number;
    vehicle?: SchoolVehicle;
}

const getVehiclesPath = (schoolUuid: string) =>
    `/api/v1/schools/memberships/${schoolUuid}/vehicles/`;

const getVehiclePath = (schoolUuid: string, vehicleUuid: string) =>
    `${getVehiclesPath(schoolUuid)}${vehicleUuid}/`;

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
    const response = await api.get(getVehiclesPath(schoolUuid));
    if (response.status === 403 || response.status === 404) return [];
    if (!response.ok) {
        throw new Error('SCHOOL_VEHICLES_FETCH_FAILED');
    }

    const raw = await response.json();
    return schoolVehiclesSchema.parse(raw);
};

export const createSchoolVehicleService = async (
    input: SchoolVehicleFormInput,
): Promise<SchoolVehicleServiceResult> => {
    const response = await api.post(getVehiclesPath(input.schoolUuid), toPayload(input));
    const vehicle = response.ok
        ? schoolVehicleSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, vehicle };
};

export const updateSchoolVehicleService = async (
    input: SchoolVehicleFormInput & { vehicleUuid: string },
): Promise<SchoolVehicleServiceResult> => {
    const response = await api.patch(
        getVehiclePath(input.schoolUuid, input.vehicleUuid),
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
): Promise<SchoolVehicleServiceResult> => {
    const response = await api.post(
        `${getVehiclePath(schoolUuid, vehicleUuid)}deactivate/`,
    );
    const vehicle = response.ok
        ? schoolVehicleSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, vehicle };
};
