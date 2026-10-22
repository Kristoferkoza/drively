import { z } from 'zod';

import { createRawSchema, schoolSlugSchema } from '@/lib/schemas/transforms';
import { serviceOrderBaseSchema } from '@/lib/school-services/service-orders';
import { serviceOrderFulfillmentStatusSchema } from '@/lib/status/service-orders';

const schoolServiceOrderSchema = serviceOrderBaseSchema.extend({
    userUuid: z.uuid(),
    customerName: z.string(),
    customerEmail: z.email(),
});

const schoolServiceOrdersResponseSchema = z.object({
    orders: z.array(schoolServiceOrderSchema),
    ordersTotalCount: z.number().int().nonnegative(),
    // Paid and not yet delivered, over every order the reader sees: the tab's count.
    awaitingFulfillmentCount: z.number().int().nonnegative(),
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
