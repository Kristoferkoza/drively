import 'server-only';

import { z } from 'zod';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

export const theorySummarySchema = z.object({
    licenseCategory: z.string().min(1).optional(),
    totalQuestions: z.number().int().nonnegative(),
    answeredQuestions: z.number().int().nonnegative(),
    accuracy: z.number().int().min(0).max(100),
    mistakesCount: z.number().int().nonnegative(),
    examAttemptsCount: z.number().int().nonnegative(),
    bestExamScore: z.number().int().nonnegative().nullable(),
    lastExamScore: z.number().int().nonnegative().nullable(),
});

export type TheorySummary = z.infer<typeof theorySummarySchema>;

export const EMPTY_THEORY_SUMMARY: TheorySummary = {
    totalQuestions: 0,
    answeredQuestions: 0,
    accuracy: 0,
    mistakesCount: 0,
    examAttemptsCount: 0,
    bestExamScore: null,
    lastExamScore: null,
};

export const getTheorySummary = async (
    licenseCategoryCode: string,
): Promise<TheorySummary> => {
    try {
        const response = await api.get(theoryApiPaths.summary.format(), {
            license_category: licenseCategoryCode,
        });
        if (!response.ok) return EMPTY_THEORY_SUMMARY;

        const raw = await response.json();
        return theorySummarySchema.parse(raw);
    } catch (error) {
        console.error('[getTheorySummary] API error:', error);
        return EMPTY_THEORY_SUMMARY;
    }
};
