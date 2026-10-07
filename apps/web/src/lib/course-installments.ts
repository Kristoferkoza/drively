import { z } from 'zod';

import { formatMoney } from '@/lib/formatters/money';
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

interface InstallmentCoverageInput {
    scheduledAmount: number;
    totalAmount: number;
}

// "Raty pokrywają X z Y": the schedule against the course price.
export const formatInstallmentCoverage = ({
    scheduledAmount,
    totalAmount,
}: InstallmentCoverageInput): string =>
    `${formatMoney(scheduledAmount)} z ${formatMoney(totalAmount)}`;

/** The schedule and its totals; the school's side passes an item that also carries the office note. */
export const createCourseInstallmentSummarySchema = <TItem extends z.ZodType>(
    item: TItem,
) =>
    z.object({
        installments: z.array(item),
        // The course price; the schedule's own sum is `scheduledAmount`.
        totalAmount: z.number(),
        scheduledAmount: z.number(),
        unscheduledAmount: z.number(),
        paidAmount: z.number(),
        outstandingAmount: z.number(),
        overdueCount: z.number(),
        overdueAmount: z.number(),
    });
