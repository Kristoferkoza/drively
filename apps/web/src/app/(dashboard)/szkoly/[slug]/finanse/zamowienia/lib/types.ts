export interface SchoolServiceOrderParams {
    search?: string;
    status?: string;
    fulfillmentStatus?: string;
    serviceType?: string;
    fulfillmentType?: string;
    limit?: number;
    offset?: number;
}

export interface SchoolServiceOrderMutationResult {
    success: boolean;
    status: number;
}
