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

export const schoolServiceOrderStatusSchema = z.enum([
    'PAID',
    'CANCELLED',
    'REFUNDED',
]);

export const schoolServiceOrderFulfillmentStatusSchema = z.enum([
    'PENDING',
    'IN_PROGRESS',
    'COMPLETED',
    'CANCELLED',
]);

export const schoolServiceOrderSchema = z.object({
    uuid: z.uuid(),
    userUuid: z.uuid(),
    customerName: z.string(),
    customerEmail: z.email(),
    schoolUuid: z.uuid(),
    serviceUuid: z.uuid(),
    serviceName: z.string(),
    status: schoolServiceOrderStatusSchema,
    serviceType: schoolServiceTypeSchema,
    fulfillmentType: schoolServiceFulfillmentTypeSchema,
    fulfillmentStatus: schoolServiceOrderFulfillmentStatusSchema,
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

export const schoolServiceOrdersResponseSchema = z.object({
    orders: z.array(schoolServiceOrderSchema),
    ordersTotalCount: z.number().int().nonnegative(),
});

export const rawSchoolServiceOrdersResponseSchema = createRawSchema(
    schoolServiceOrdersResponseSchema,
);

export const schoolServiceOrderFulfillmentFormSchema = z.object({
    schoolSlug: schoolSlugSchema,
    orderUuid: z.uuid(),
    fulfillmentStatus: schoolServiceOrderFulfillmentStatusSchema,
    fulfillmentNote: z.string().trim().max(1000).default(''),
});

export type SchoolServiceOrderStatus = z.infer<
    typeof schoolServiceOrderStatusSchema
>;
export type SchoolServiceOrderFulfillmentStatus = z.infer<
    typeof schoolServiceOrderFulfillmentStatusSchema
>;
export type SchoolServiceOrder = z.infer<typeof schoolServiceOrderSchema>;
export type SchoolServiceOrdersResponse = z.infer<
    typeof schoolServiceOrdersResponseSchema
>;
export type SchoolServiceOrderFulfillmentFormData = z.infer<
    typeof schoolServiceOrderFulfillmentFormSchema
>;
