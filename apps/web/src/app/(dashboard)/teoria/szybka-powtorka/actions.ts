'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import { submitPracticeAnswer } from '../lib/practice-answer-actions';
import type { QuickReviewAnswerKey } from '../lib/quick-review';
import type { SubmitQuickReviewAnswerState } from './types';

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
