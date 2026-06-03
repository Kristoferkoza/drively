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

export const practicalExamAttemptListResponseSchema = z.object({
    items: z.array(courseExamSchema),
    totalCount: z.int().nonnegative(),
    summary: practicalExamAttemptSummarySchema,
});

export type PracticalExamAttemptSummary = z.infer<
    typeof practicalExamAttemptSummarySchema
>;
export type PracticalExamAttemptListResponse = z.infer<
    typeof practicalExamAttemptListResponseSchema
>;
