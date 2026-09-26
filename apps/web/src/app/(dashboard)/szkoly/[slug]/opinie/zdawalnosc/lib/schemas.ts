import z from 'zod';

import { courseExamSchema } from '@/lib/course-exams/schemas';
import { paginatedSchema } from '@/lib/pagination';
import { safeGet } from '@/utils/safe-get';

// The membership data scope a figure was counted over, as the backend reports it.
const passRateScopeSchema = z.enum(['school', 'branches', 'own']);
type PassRateScope = z.infer<typeof passRateScopeSchema>;

const PASS_RATE_SCOPE_NOTES: Record<PassRateScope, string> = {
    school: 'Liczone dla całej szkoły.',
    branches: 'Liczone dla kursantów Twoich oddziałów.',
    own: 'Liczone dla Twoich kursantów.',
};

export const getPassRateScopeNote = (scope: PassRateScope) =>
    safeGet(PASS_RATE_SCOPE_NOTES, scope);

const practicalExamAttemptSummarySchema = z.object({
    passRate: z.int().min(0).max(100),
    totalAttempts: z.int().nonnegative(),
    countedAttempts: z.int().nonnegative(),
    passedAttempts: z.int().nonnegative(),
    failedAttempts: z.int().nonnegative(),
    scheduledAttempts: z.int().nonnegative(),
    cancelledAttempts: z.int().nonnegative(),
    scope: passRateScopeSchema,
});

// The same exam population as the summary, split by who taught and
// by category, so the school can compare itself with the starosta's published
// analysis (art. 43 ust. 1 pkt 6).
const passRateBreakdownSchema = z.object({
    scope: passRateScopeSchema,
    instructors: z.array(
        z.object({
            uuid: z.string(),
            name: z.string(),
            totalCount: z.int().nonnegative(),
            passedCount: z.int().nonnegative(),
            passRate: z.int().min(0).max(100),
        }),
    ),
    categories: z.array(
        z.object({
            category: z.string(),
            totalCount: z.int().nonnegative(),
            passedCount: z.int().nonnegative(),
            passRate: z.int().min(0).max(100),
        }),
    ),
});

export const practicalExamAttemptListResponseSchema = paginatedSchema(
    courseExamSchema,
).extend({
    summary: practicalExamAttemptSummarySchema,
    breakdown: passRateBreakdownSchema,
});

export type PracticalExamAttemptSummary = z.infer<
    typeof practicalExamAttemptSummarySchema
>;
export type PassRateBreakdown = z.infer<typeof passRateBreakdownSchema>;
export type PracticalExamAttemptListResponse = z.infer<
    typeof practicalExamAttemptListResponseSchema
>;
