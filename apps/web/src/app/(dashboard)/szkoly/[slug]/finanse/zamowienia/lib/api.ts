import 'server-only';

import { api, queryRequired, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { readMutation } from '@/server/read-mutation';

import {
    rawSchoolServiceOrdersResponseSchema,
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
    dateFrom,
    dateTo,
    sortBy,
    limit,
    offset,
}: SchoolServiceOrderParams): QueryParams => ({
    q: search,
    status,
    fulfillmentStatus,
    serviceType,
    fulfillmentType,
    dateFrom,
    dateTo,
    sortBy,
    limit,
    offset,
});

export const getSchoolServiceOrders = async (
    schoolSlug: string,
    params: SchoolServiceOrderParams = {},
): Promise<SchoolServiceOrdersResponse> => {
    return queryRequired(
        schoolsApiPaths.membershipServiceOrders.format({ schoolSlug }),
        rawSchoolServiceOrdersResponseSchema,
        { params: buildSchoolServiceOrderParams(params) },
    );
};

export const updateSchoolServiceOrderFulfillmentService = async (
    input: SchoolServiceOrderFulfillmentFormData,
): Promise<SchoolServiceOrderMutationResult> => {
    const response = await api.patch(
        schoolsApiPaths.membershipServiceOrder.format({
            schoolSlug: input.schoolSlug,
            orderUuid: input.orderUuid,
        }),
        {
            fulfillmentStatus: input.fulfillmentStatus,
            fulfillmentNote: input.fulfillmentNote,
        },
    );

    return readMutation(response, {
        key: 'saved',
        fallbackMessage: 'Nie udało się zaktualizować realizacji.',
        failureCode: 'SCHOOL_SERVICE_ORDER_FULFILLMENT_FAILED',
    });
};
