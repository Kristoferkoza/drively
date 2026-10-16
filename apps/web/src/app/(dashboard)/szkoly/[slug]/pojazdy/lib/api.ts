import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

import {
    schoolVehicleSchema,
    schoolVehicleSummarySchema,
    schoolVehiclesSchema,
    type SchoolVehicle,
    type SchoolVehicleFormInput,
    type SchoolVehicleSummary,
} from './schemas';
import type { SchoolVehicleMutationResult } from './types';
import { buildVehiclePayload } from './vehicle-payload';

const toVehicleMutationResult = (
    response: Response,
): Promise<SchoolVehicleMutationResult> =>
    readMutation(response, {
        key: 'vehicle',
        parse: (raw) => schoolVehicleSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać pojazdu.',
        failureCode: 'SCHOOL_VEHICLE_SAVE_FAILED',
        refusalStatuses: [400, 403, 404, 409],
    });

export const getSchoolVehicleSummary = async (
    schoolSlug: string,
): Promise<SchoolVehicleSummary | null> =>
    query(
        schoolsApiPaths.membershipVehicleSummary.format({ schoolSlug }),
        schoolVehicleSummarySchema.nullable(),
        { fallback: null, fallbackStatuses: [403, 404] },
    );

export const getSchoolVehicles = async (
    schoolSlug: string,
    // `search` matches the brand, model and registration number.
    params: { branch?: string; search?: string; status?: string } = {},
): Promise<SchoolVehicle[]> => {
    return query(
        schoolsApiPaths.membershipVehicles.format({ schoolSlug }),
        schoolVehiclesSchema,
        {
            params,
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const createSchoolVehicleService = async (
    input: SchoolVehicleFormInput,
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipVehicles.format({
            schoolSlug: input.schoolSlug,
        }),
        buildVehiclePayload(input),
    );

    return toVehicleMutationResult(response);
};

export const updateSchoolVehicleService = async (
    input: SchoolVehicleFormInput & { vehicleUuid: string },
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipVehicle.format({
            schoolSlug: input.schoolSlug,
            vehicleUuid: input.vehicleUuid,
        }),
        {
            ...buildVehiclePayload(input),
            expectedUpdatedAt: input.expectedUpdatedAt,
        },
    );

    return toVehicleMutationResult(response);
};

export const deactivateSchoolVehicleService = async (
    schoolSlug: string,
    vehicleUuid: string,
): Promise<SchoolVehicleMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipVehicleDeactivate.format({
            schoolSlug,
            vehicleUuid,
        }),
    );

    return toVehicleMutationResult(response);
};
