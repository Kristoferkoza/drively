'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import {
    submitPracticeAnswer,
    type PracticeAnswerResult,
} from '../lib/practice-answer-actions';
import type { QuickReviewAnswerKey } from '../lib/quick-review';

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
