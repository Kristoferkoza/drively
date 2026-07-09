import 'server-only';

import { api, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    rawSchoolServiceOrdersResponseSchema,
    schoolServiceOrderSchema,
    type SchoolServiceOrder,
    type SchoolServiceOrderFulfillmentFormData,
    type SchoolServiceOrdersResponse,
} from './schemas';
import type {
    SchoolServiceOrderMutationResult,
    SchoolServiceOrderParams,
} from './types';

const buildSchoolServiceOrderParams = ({
    search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
}: SchoolServiceOrderParams): QueryParams => ({
    q: search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    limit,
    offset,
});

export const getSchoolServiceOrders = async (
    schoolUuid: string,
    params: SchoolServiceOrderParams = {},
): Promise<SchoolServiceOrdersResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipServiceOrders.format({ schoolUuid }),
        rawSchoolServiceOrdersResponseSchema,
        { params: buildSchoolServiceOrderParams(params) },
    );
};

export const getSchoolServiceOrder = async (
    schoolUuid: string,
    orderUuid: string,
): Promise<SchoolServiceOrder> => {
    return queryRequired(
        schoolsApiPaths.membershipServiceOrder.format({
            schoolUuid,
            orderUuid,
        }),
        schoolServiceOrderSchema,
    );
};

export const updateSchoolServiceOrderFulfillmentService = async (
    input: SchoolServiceOrderFulfillmentFormData,
): Promise<SchoolServiceOrderMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipServiceOrder.format({
            schoolUuid: input.schoolUuid,
            orderUuid: input.orderUuid,
        }),
        {
            fulfillmentStatus: input.fulfillmentStatus,
            fulfillmentNote: input.fulfillmentNote,
        },
    );

    return { success: response.ok, status: response.status };
};
