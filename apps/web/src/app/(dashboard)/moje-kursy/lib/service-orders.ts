import { z } from 'zod';

import { createRawSchema } from '@/lib/schemas/transforms';
import { serviceOrderBaseSchema } from '@/lib/school-services/service-orders';

const myServiceOrderSchema = serviceOrderBaseSchema.extend({
    schoolName: z.string().min(1),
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
