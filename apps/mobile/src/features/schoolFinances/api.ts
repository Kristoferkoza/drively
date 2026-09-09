import { z } from 'zod';

import { fetchValidated } from '@/lib/api/client';

// The panel's payload also carries a revenue series and a settlement breakdown,
// which are desk material, so only the summary is read here. These amounts are
// already whole zloty, so format them with `formatPlnAmount`.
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
