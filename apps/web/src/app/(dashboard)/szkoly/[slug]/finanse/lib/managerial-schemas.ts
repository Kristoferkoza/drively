import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';

// L26-AN-10 slice 4/8: the managerial figures AN-010 asked for that the page
// did not have. Kept in its own schema file, and behind its own endpoint,
// because these numbers describe the whole school while the overview above them
// reacts to the finance filter bar. Two numbers with one name and different
// filters is the confusion the metrics dictionary already records once.
const managerialFinanceSchema = z.object({
    refunds: z.object({
        amount: z.number(),
        count: z.number(),
    }),
    complaints: z.object({
        total: z.number(),
        open: z.number(),
        resolved: z.number(),
        // A rejected complaint never becomes a refund, so a refunds-only figure
        // would hide it. It is the half a school most needs to see.
        rejected: z.number(),
    }),
    revenueByOffer: z.array(
        z.object({
            offerUuid: z.string(),
            title: z.string(),
            revenue: z.number(),
            paymentsCount: z.number(),
        }),
    ),
    economics: z.object({
        enrollmentCount: z.number(),
        payingEnrollmentCount: z.number(),
        averageEnrollmentValue: z.number().nullable(),
        installmentEnrollmentCount: z.number(),
        installmentShare: z.number().nullable(),
    }),
    services: z.object({
        extraLessonsAmount: z.number(),
        extraLessonsCount: z.number(),
        otherServicesAmount: z.number(),
        otherServicesCount: z.number(),
    }),
    settlements: z.object({
        pendingAmount: z.number(),
        pendingCount: z.number(),
        paidAmount: z.number(),
        paidCount: z.number(),
        lastPaidAt: dateTimeSchema.nullable(),
    }),
});

export const rawManagerialFinanceSchema = createRawSchema(
    managerialFinanceSchema,
);

export type ManagerialFinance = z.infer<typeof managerialFinanceSchema>;
