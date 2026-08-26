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
 * QA-MOBILE-023: these amounts are already whole zloty, not minor units. They
 * trace back to `SchoolCourseOffer.base_price` (a plain `PositiveIntegerField`
 * with no cents scaling, `apps/backend/apps/schools/models/offers.py`), the
 * same field the web panel reads unconverted on this endpoint. Format them
 * with `formatPlnAmount` (`apps/mobile/src/lib/money.ts`), never `formatAmount`
 * from the payments module.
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
