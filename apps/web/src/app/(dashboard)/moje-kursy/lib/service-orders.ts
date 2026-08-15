import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import {
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from '@/lib/school-services';
import {
    serviceOrderFulfillmentStatusSchema,
    serviceOrderStatusSchema,
} from '@/lib/school-services/service-orders';

const myServiceOrderSchema = z.object({
    uuid: z.uuid(),
    schoolUuid: z.uuid(),
    schoolName: z.string().min(1),
    serviceUuid: z.uuid(),
    serviceName: z.string().min(1),
    status: serviceOrderStatusSchema,
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    fulfillmentStatus: serviceOrderFulfillmentStatusSchema,
    quantity: z.number().int().positive(),
    unitLabel: z.string().min(1),
    unitPrice: z.number().int().nonnegative(),
    totalAmount: z.number().int().nonnegative(),
    sourceLabel: z.string(),
    paidAt: dateTimeSchema.nullable(),
    fulfilledAt: dateTimeSchema.nullable(),
    fulfillmentNote: z.string(),
    drivingHourBalanceUuid: z.uuid().nullable(),
    metadata: z.record(z.string(), z.unknown()).default({}),
    createdAt: dateTimeSchema,
    updatedAt: dateTimeSchema,
});

const myServiceOrdersResponseSchema = z.object({
    orders: z.array(myServiceOrderSchema),
    ordersTotalCount: z.number().int().nonnegative(),
});

export const rawMyServiceOrdersResponseSchema = createRawSchema(
    myServiceOrdersResponseSchema,
);

export type MyServiceOrder = z.infer<typeof myServiceOrderSchema>;
export type MyServiceOrdersResponse = z.infer<
    typeof myServiceOrdersResponseSchema
>;
