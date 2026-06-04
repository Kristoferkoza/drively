'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from '../../lib/categories';
import type { AnswerKey } from '../../lib/category-questions';

const categoryPracticeAnswerResultSchema = z.object({
    sourceQuestionId: z.string().min(1),
    selectedAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    isCorrect: z.boolean(),
    correctAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    explanation: z.string().nullable(),
    answeredAt: z.string().min(1),
    resolved: z.boolean(),
});

export type CategoryPracticeAnswerResult = z.infer<
    typeof categoryPracticeAnswerResultSchema
>;

export type SubmitCategoryPracticeAnswerState =
    | { success: true; result: CategoryPracticeAnswerResult }
    | { success: false; message: string };

export const submitCategoryPracticeAnswerAction = async (
    categoryId: string,
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitCategoryPracticeAnswerState> => {
    const categoryResult = theoryModuleIdSchema.safeParse(categoryId);
    if (
        !categoryResult.success ||
        !sourceQuestionId ||
        !selectedAnswer ||
        !licenseCategoryCode
    ) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await api.post(
            theoryApiPaths.categoryQuestionAnswer.format({
                categoryId: categoryResult.data,
                sourceQuestionId,
            }),
            { selectedAnswer, licenseCategory: licenseCategoryCode },
        );

        if (!response.ok) {
            return { success: false, message: INVALID_DATA_MESSAGE };
        }

        const raw = await response.json();
        const parsed = categoryPracticeAnswerResultSchema.safeParse(raw);
        if (!parsed.success) {
            return { success: false, message: UNEXPECTED_SERVER_ERROR };
        }

        return { success: true, result: parsed.data };
    } catch (error) {
        console.error('[submitCategoryPracticeAnswerAction] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
