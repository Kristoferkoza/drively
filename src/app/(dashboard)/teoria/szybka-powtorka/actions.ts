'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import type { QuickReviewAnswerKey } from '../lib/quick-review';
import {
    submitPracticeAnswer,
    type PracticeAnswerResult,
} from '../lib/practice-answer-actions';

export type QuickReviewAnswerResult = PracticeAnswerResult;

export type SubmitQuickReviewAnswerState =
    | { success: true; result: QuickReviewAnswerResult }
    | { success: false; message: string };

export const submitQuickReviewAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: QuickReviewAnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitQuickReviewAnswerState> => {
    return submitPracticeAnswer({
        sourceQuestionId,
        selectedAnswer,
        licenseCategoryCode,
        path: theoryApiPaths.quickReviewAnswer.format({ sourceQuestionId }),
        logLabel: 'submitQuickReviewAnswerAction',
    });
};
