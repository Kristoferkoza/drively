import 'server-only';

import { z } from 'zod';

import { query } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

const theorySummarySchema = z.object({
    licenseCategory: z.string().min(1).optional(),
    totalQuestions: z.number().int().nonnegative(),
    answeredQuestions: z.number().int().nonnegative(),
    accuracy: z.number().int().min(0).max(100),
    mistakesCount: z.number().int().nonnegative(),
    examAttemptsCount: z.number().int().nonnegative(),
    bestExamScore: z.number().int().nonnegative().nullable(),
    lastExamScore: z.number().int().nonnegative().nullable(),
    // The attempt still running, with the server's remaining time at read time.
    inProgressExam: z
        .object({
            sessionId: z.uuid(),
            currentIndex: z.number().int().nonnegative(),
            totalQuestions: z.number().int().positive(),
            remainingSeconds: z.number().int().nonnegative(),
        })
        .nullable(),
});

export type TheorySummary = z.infer<typeof theorySummarySchema>;
export type InProgressExam = NonNullable<TheorySummary['inProgressExam']>;

const EMPTY_THEORY_SUMMARY: TheorySummary = {
    totalQuestions: 0,
    answeredQuestions: 0,
    accuracy: 0,
    mistakesCount: 0,
    examAttemptsCount: 0,
    bestExamScore: null,
    lastExamScore: null,
    inProgressExam: null,
};

export const getTheorySummary = async (
    licenseCategoryCode: string,
): Promise<TheorySummary> => {
    return query(theoryApiPaths.summary.format(), theorySummarySchema, {
        params: { licenseCategory: licenseCategoryCode },
        fallback: EMPTY_THEORY_SUMMARY,
        fallbackStatuses: [403, 404],
    });
};
