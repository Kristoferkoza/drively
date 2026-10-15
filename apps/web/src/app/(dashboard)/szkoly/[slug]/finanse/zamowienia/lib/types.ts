import type { MutationResult } from '@/server/read-mutation';

export interface SchoolServiceOrderParams {
    search?: string;
    status?: string;
    fulfillmentStatus?: string;
    serviceType?: string;
    fulfillmentType?: string;
    dateFrom?: string;
    dateTo?: string;
    sortBy?: string;
    limit?: number;
    offset?: number;
}

export type SchoolServiceOrderMutationResult = MutationResult<'saved'>;
