export interface MyServiceOrderParams {
    search?: string;
    status?: string;
    fulfillmentStatus?: string;
    serviceType?: string;
    fulfillmentType?: string;
    limit?: number;
    offset?: number;
}
