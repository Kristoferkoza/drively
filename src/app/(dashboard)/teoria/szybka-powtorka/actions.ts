'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import type { QuickReviewAnswerKey } from '../lib/quick-review';

const quickReviewAnswerResultSchema = z.object({
    sourceQuestionId: z.string().min(1),
    selectedAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    isCorrect: z.boolean(),
    correctAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    explanation: z.string().nullable(),
    answeredAt: z.string().min(1),
    resolved: z.boolean(),
});

export type QuickReviewAnswerResult = z.infer<
    typeof quickReviewAnswerResultSchema
>;

export type SubmitQuickReviewAnswerState =
    | { success: true; result: QuickReviewAnswerResult }
    | { success: false; message: string };

export const submitQuickReviewAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: QuickReviewAnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitQuickReviewAnswerState> => {
    if (!sourceQuestionId || !selectedAnswer || !licenseCategoryCode) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await api.post(
            theoryApiPaths.quickReviewAnswer.format({ sourceQuestionId }),
            { selectedAnswer, licenseCategory: licenseCategoryCode },
        );

        if (!response.ok) {
            return { success: false, message: INVALID_DATA_MESSAGE };
        }

        const raw = await response.json();
        const parsed = quickReviewAnswerResultSchema.safeParse(raw);
        if (!parsed.success) {
            return { success: false, message: UNEXPECTED_SERVER_ERROR };
        }

        return { success: true, result: parsed.data };
    } catch (error) {
        console.error('[submitQuickReviewAnswerAction] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
