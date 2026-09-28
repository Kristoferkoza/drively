import { z } from 'zod';

import { createRawSchema, dateTimeSchema } from '@/lib/schemas/transforms';
import { formatCountPl } from '@/utils/pluralize-pl';

// Its own schema file and its own endpoint, because these numbers describe the
// whole school while the overview above them reacts to the finance filter bar.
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
        // Paid in full, the finance summary's "Opłacone kursy" count.
        paidEnrollmentCount: z.number(),
        // The charge arrived, but part or all of it has gone back.
        partlyPaidEnrollmentCount: z.number(),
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
    settlements: z
        .object({
            inProgressAmount: z.number(),
            inProgressCount: z.number(),
            paidAmount: z.number(),
            paidCount: z.number(),
            lastPaidAt: dateTimeSchema.nullable(),
        })
        .nullable(),
});

export const rawManagerialFinanceSchema = createRawSchema(
    managerialFinanceSchema,
);

export type ManagerialFinance = z.infer<typeof managerialFinanceSchema>;

// The courses the average is taken over, the partly paid ones named apart.
export const describeAverageEnrollmentBase = ({
    paidEnrollmentCount,
    partlyPaidEnrollmentCount,
    enrollmentCount,
}: ManagerialFinance['economics']): string => {
    const paid = formatCountPl(paidEnrollmentCount, {
        one: 'opłaconego',
        few: 'opłaconych',
        many: 'opłaconych',
    });
    if (partlyPaidEnrollmentCount === 0) {
        return `z ${paid} z ${enrollmentCount}`;
    }
    const partlyPaid = formatCountPl(partlyPaidEnrollmentCount, {
        one: 'spłaconego częściowo',
        few: 'spłaconych częściowo',
        many: 'spłaconych częściowo',
    });
    return `z ${paid} i ${partlyPaid} z ${enrollmentCount}`;
};
