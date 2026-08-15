import { z } from 'zod';

import {
    createRawSchema,
    dateTimeSchema,
    schoolSlugSchema,
} from '@/lib/schemas/transforms';
import {
    schoolServiceFulfillmentTypeSchema,
    schoolServiceTypeSchema,
} from '@/lib/school-services';
import {
    serviceOrderFulfillmentStatusSchema,
    serviceOrderStatusSchema,
} from '@/lib/school-services/service-orders';

const schoolServiceOrderSchema = z.object({
    uuid: z.uuid(),
    userUuid: z.uuid(),
    customerName: z.string(),
    customerEmail: z.email(),
    schoolUuid: z.uuid(),
    serviceUuid: z.uuid(),
    serviceName: z.string(),
    status: serviceOrderStatusSchema,
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    fulfillmentStatus: serviceOrderFulfillmentStatusSchema,
    quantity: z.number().int().positive(),
    unitLabel: z.string(),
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

const schoolServiceOrdersResponseSchema = z.object({
    orders: z.array(schoolServiceOrderSchema),
    ordersTotalCount: z.number().int().nonnegative(),
});

export const rawSchoolServiceOrdersResponseSchema = createRawSchema(
    schoolServiceOrdersResponseSchema,
);

export const schoolServiceOrderFulfillmentFormSchema = z.object({
    schoolSlug: schoolSlugSchema,
    orderUuid: z.uuid(),
    fulfillmentStatus: serviceOrderFulfillmentStatusSchema,
    fulfillmentNote: z.string().trim().max(1000).default(''),
});

export type SchoolServiceOrder = z.infer<typeof schoolServiceOrderSchema>;
export type SchoolServiceOrdersResponse = z.infer<
    typeof schoolServiceOrdersResponseSchema
>;
export type SchoolServiceOrderFulfillmentFormData = z.infer<
    typeof schoolServiceOrderFulfillmentFormSchema
>;
