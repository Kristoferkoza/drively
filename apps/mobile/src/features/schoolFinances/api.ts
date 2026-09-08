import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// The panel's payload also carries a revenue series, per-category totals and a
// settlement breakdown, which are desk material. A phone answers "did this
// month work out and is anybody late", so only the summary is read here. These
// amounts are already whole zloty, tracing back to `SchoolCourseOffer.base_price`,
// so format them with `formatPlnAmount`, never the payments `formatAmount`.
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
