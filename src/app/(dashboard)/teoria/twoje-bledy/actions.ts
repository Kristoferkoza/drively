'use server';

import { z } from 'zod';

import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';
import { theoryApiPaths } from '@/server/api-paths/theory';

import type { AnswerKey } from '../lib/mistakes';

const mistakeAnswerResultSchema = z.object({
    sourceQuestionId: z.string().min(1),
    selectedAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    isCorrect: z.boolean(),
    correctAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    explanation: z.string().nullable(),
    answeredAt: z.string().min(1),
    resolved: z.boolean(),
});

export type MistakeAnswerResult = z.infer<typeof mistakeAnswerResultSchema>;

export type SubmitMistakeAnswerState =
    | { success: true; result: MistakeAnswerResult }
    | { success: false; message: string };

export const submitMistakeAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitMistakeAnswerState> => {
    if (!sourceQuestionId || !selectedAnswer || !licenseCategoryCode) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    try {
        const response = await api.post(
            theoryApiPaths.mistakeAnswer.format({ sourceQuestionId }),
            { selectedAnswer, licenseCategory: licenseCategoryCode },
        );

        if (!response.ok) {
            return { success: false, message: INVALID_DATA_MESSAGE };
        }

        const raw = await response.json();
        const parsed = mistakeAnswerResultSchema.safeParse(raw);
        if (!parsed.success) {
            return { success: false, message: UNEXPECTED_SERVER_ERROR };
        }

        return { success: true, result: parsed.data };
    } catch (error) {
        console.error('[submitMistakeAnswerAction] API error:', error);
        return { success: false, message: UNEXPECTED_SERVER_ERROR };
    }
};
