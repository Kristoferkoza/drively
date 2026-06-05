'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import type { AnswerKey } from '../lib/mistakes';
import {
    submitPracticeAnswer,
    type PracticeAnswerResult,
} from '../lib/practice-answer-actions';

export type MistakeAnswerResult = PracticeAnswerResult;

export type SubmitMistakeAnswerState =
    | { success: true; result: MistakeAnswerResult }
    | { success: false; message: string };

export const submitMistakeAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitMistakeAnswerState> => {
    return submitPracticeAnswer({
        sourceQuestionId,
        selectedAnswer,
        licenseCategoryCode,
        path: theoryApiPaths.mistakeAnswer.format({ sourceQuestionId }),
        logLabel: 'submitMistakeAnswerAction',
    });
};
