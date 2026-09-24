import { z } from 'zod';

import { dateSchema, dateTimeSchema } from '@/lib/schemas/transforms';

/** An agreed instalment as the learner and the school both read it. */
export const courseInstallmentSchema = z.object({
    uuid: z.string(),
    amount: z.number(),
    dueOn: dateSchema,
    paidAt: dateTimeSchema.nullable(),
    isPaid: z.boolean(),
    isOverdue: z.boolean(),
});

/** The schedule and its totals; the school's side passes an item that also carries the office note. */
export const createCourseInstallmentSummarySchema = <TItem extends z.ZodType>(
    item: TItem,
) =>
    z.object({
        installments: z.array(item),
        totalAmount: z.number(),
        paidAmount: z.number(),
        outstandingAmount: z.number(),
        overdueCount: z.number(),
        overdueAmount: z.number(),
    });
