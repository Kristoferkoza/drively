import 'server-only';

import { z } from 'zod';

import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

const examAttemptSchema = z.object({
    sessionId: z.uuid(),
    licenseCategory: z.string().min(1).optional(),
    status: z.enum(['finished', 'expired']),
    startedAt: z.string().min(1),
    finishedAt: z.string().min(1).nullable(),
    durationSeconds: z.number().int().nonnegative().nullable(),
    score: z.number().int().nonnegative(),
    maxScore: z.number().int().positive(),
    passScore: z.number().int().positive(),
    passed: z.boolean(),
    correctAnswers: z.number().int().nonnegative(),
    totalAnswers: z.number().int().positive(),
});

export const examAttemptListSchema = z.array(examAttemptSchema);

export type ExamAttempt = z.infer<typeof examAttemptSchema>;

export const getExamAttempts = async (
    licenseCategoryCode: string,
): Promise<ExamAttempt[]> => {
    try {
        const response = await api.get(theoryApiPaths.examAttempts.format(), {
            license_category: licenseCategoryCode,
        });
        if (!response.ok) return [];

        const raw = await response.json();
        return examAttemptListSchema.parse(raw);
    } catch (error) {
        console.error('[getExamAttempts] API error:', error);
        return [];
    }
};
