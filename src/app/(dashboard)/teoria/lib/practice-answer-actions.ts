import 'server-only';

import { z } from 'zod';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';

const practiceAnswerResultSchema = z.object({
    sourceQuestionId: z.string().min(1),
    selectedAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    isCorrect: z.boolean(),
    correctAnswer: z.enum(['TAK', 'NIE', 'A', 'B', 'C']),
    explanation: z.string().nullable(),
    answeredAt: z.string().min(1),
    resolved: z.boolean(),
});

export type PracticeAnswerResult = z.infer<typeof practiceAnswerResultSchema>;

export type SubmitPracticeAnswerState =
    | { success: true; result: PracticeAnswerResult }
    | { success: false; message: string };

interface SubmitPracticeAnswerConfig {
    sourceQuestionId: string;
    selectedAnswer: string;
    licenseCategoryCode: string;
    path: string;
    logLabel: string;
}

export const submitPracticeAnswer = async ({
    sourceQuestionId,
    selectedAnswer,
    licenseCategoryCode,
    path,
    logLabel,
}: SubmitPracticeAnswerConfig): Promise<SubmitPracticeAnswerState> => {
    if (!sourceQuestionId || !selectedAnswer || !licenseCategoryCode) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return runMutationAction<Response, SubmitPracticeAnswerState>({
        mutate: () =>
            api.post(path, {
                selectedAnswer,
                licenseCategory: licenseCategoryCode,
            }),
        isSuccess: responseSucceeded,
        failure: () => ({ success: false, message: INVALID_DATA_MESSAGE }),
        success: async (response) => {
            const parsed = practiceAnswerResultSchema.safeParse(
                await response.json(),
            );

            if (!parsed.success) {
                return {
                    success: false,
                    message: UNEXPECTED_SERVER_ERROR,
                };
            }

            return { success: true, result: parsed.data };
        },
        errorMessage: UNEXPECTED_SERVER_ERROR,
        logLabel,
    });
};
