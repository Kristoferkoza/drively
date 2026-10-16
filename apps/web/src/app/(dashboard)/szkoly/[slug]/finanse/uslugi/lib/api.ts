import 'server-only';

import { api, query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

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

const toServiceMutationResult = (
    response: Response,
): Promise<SchoolServiceMutationResult> =>
    readMutation(response, {
        key: 'service',
        parse: (raw) => schoolServiceSchema.parse(raw),
        fallbackMessage: 'Nie udało się zapisać usługi.',
        failureCode: 'SCHOOL_SERVICE_SAVE_FAILED',
        refusalStatuses: [400, 403, 404, 409],
    });

export const getSchoolServices = async (
    schoolSlug: string,
): Promise<SchoolService[]> => {
    return query(
        schoolsApiPaths.membershipServices.format({ schoolSlug }),
        schoolServicesSchema,
        {
            fallback: [],
            fallbackStatuses: [403, 404],
        },
    );
};

export const createSchoolServiceService = async (
    input: SchoolServiceFormData,
): Promise<SchoolServiceMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipServices.format({
            schoolSlug: input.schoolSlug,
        }),
        toPayload(input),
    );
    return toServiceMutationResult(response);
};

export const updateSchoolServiceService = async (
    input: SchoolServiceFormData & { serviceUuid: string },
): Promise<SchoolServiceMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipService.format({
            schoolSlug: input.schoolSlug,
            serviceUuid: input.serviceUuid,
        }),
        { ...toPayload(input), expectedUpdatedAt: input.expectedUpdatedAt },
    );
    return toServiceMutationResult(response);
};

export const deactivateSchoolServiceService = async (
    schoolSlug: string,
    serviceUuid: string,
): Promise<SchoolServiceMutationResult> => {
    const response = await api.post(
        schoolsApiPaths.membershipServiceDeactivate.format({
            schoolSlug,
            serviceUuid,
        }),
    );
    return toServiceMutationResult(response);
};
