import z from 'zod';

import { courseExamSchema } from '@/lib/course-exams/schemas';

export const practicalExamAttemptSummarySchema = z.object({
    passRate: z.int().min(0).max(100),
    totalAttempts: z.int().nonnegative(),
    countedAttempts: z.int().nonnegative(),
    passedAttempts: z.int().nonnegative(),
    failedAttempts: z.int().nonnegative(),
    scheduledAttempts: z.int().nonnegative(),
    cancelledAttempts: z.int().nonnegative(),
});

// L26-AN-06: the same exam population as the summary, split by who taught and
// by category, so the school can compare itself with the starosta's published
// analysis (art. 43 ust. 1 pkt 6).
export const passRateBreakdownSchema = z.object({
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

export const practicalExamAttemptListResponseSchema = z.object({
    items: z.array(courseExamSchema),
    totalCount: z.int().nonnegative(),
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
