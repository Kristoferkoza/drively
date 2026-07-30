import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

/**
 * The school's money, as an owner checks it between lessons.
 *
 * The panel's payload also carries a monthly revenue series, per-category
 * totals, a payment list and a settlement breakdown. Those are desk material -
 * charts and reconciliation. What a phone answers is "did this month work out and
 * is anybody late", so only the summary is read here.
 *
 * Amounts are minor units, like everywhere else in this product.
 */
const summarySchema = z.object({
    monthlyRevenue: z.number().int(),
    monthlySellerAmount: z.number().int(),
    monthlyPlatformFeeAmount: z.number().int(),
    totalRevenue: z.number().int(),
    totalSellerAmount: z.number().int(),
    outstandingAmount: z.number().int(),
    paidCount: z.number().int(),
    overdueCount: z.number().int(),
});

const overviewSchema = z.object({
    summary: summarySchema,
});

export type SchoolFinanceSummary = z.infer<typeof summarySchema>;

export function fetchSchoolFinances(
    schoolUuid: string,
): Promise<SchoolFinanceSummary> {
    return fetchValidated(
        overviewSchema,
        `/api/v1/schools/memberships/${schoolUuid}/finances/`,
    ).then((page) => page.summary);
}
