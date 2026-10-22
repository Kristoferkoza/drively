import 'server-only';

import { responseSucceeded, runMutationAction } from '@/lib/actions';
import { parseApiErrorMessageOrUndefined } from '@/lib/api-errors';
import { INVALID_DATA_MESSAGE, UNEXPECTED_SERVER_ERROR } from '@/lib/errors';
import { api } from '@/server';

import {
    practiceAnswerResultSchema,
    type SubmitPracticeAnswerState,
} from './schemas';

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
        // Surface the backend's own reason (e.g. "brak aktywnej subskrypcji")
        // instead of the same generic line for every rejected answer.
        failure: async (response) => ({
            success: false,
            message:
                (await parseApiErrorMessageOrUndefined(response)) ??
                INVALID_DATA_MESSAGE,
        }),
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
