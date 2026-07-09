import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    schoolServiceSchema,
    schoolServicesSchema,
    type SchoolService,
    type SchoolServiceFormData,
} from './schemas';
import type { SchoolServiceMutationResult } from './types';

const toPayload = (input: SchoolServiceFormData) => ({
    name: input.name,
    description: input.description,
    serviceType: input.serviceType,
    fulfillmentType: input.fulfillmentType,
    categories: input.categories,
    courseAddonPrice: input.courseAddonPrice,
    standalonePrice: input.standalonePrice,
    unitLabel: input.unitLabel,
    minQuantity: input.minQuantity,
    maxQuantity: input.maxQuantity,
    courseAddonDiscountRules: input.courseAddonDiscountRules,
    standaloneDiscountRules: input.standaloneDiscountRules,
    availableAsCourseAddon: input.availableAsCourseAddon,
    availableStandalone: input.availableStandalone,
    isActive: input.isActive,
    sortOrder: input.sortOrder,
});

export const getSchoolServices = async (
    schoolUuid: string,
): Promise<SchoolService[]> => {
    return query(
        schoolsApiPaths.membershipServices.format({ schoolUuid }),
        schoolServicesSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};

export const createSchoolServiceService = async (
    input: SchoolServiceFormData,
): Promise<SchoolServiceMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipServices.format({
            schoolUuid: input.schoolUuid,
        }),
        toPayload(input),
    );
    const service = response.ok
        ? schoolServiceSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, service };
};

export const updateSchoolServiceService = async (
    input: SchoolServiceFormData & { serviceUuid: string },
): Promise<SchoolServiceMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipService.format({
            schoolUuid: input.schoolUuid,
            serviceUuid: input.serviceUuid,
        }),
        toPayload(input),
    );
    const service = response.ok
        ? schoolServiceSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, service };
};

export const deactivateSchoolServiceService = async (
    schoolUuid: string,
    serviceUuid: string,
): Promise<SchoolServiceMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipServiceDeactivate.format({
            schoolUuid,
            serviceUuid,
        }),
    );
    const service = response.ok
        ? schoolServiceSchema.parse(await response.json())
        : undefined;

    return { success: response.ok, status: response.status, service };
};
