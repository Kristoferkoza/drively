'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import { submitPracticeAnswer } from '../lib/practice-answer-actions';
import type { SubmitPracticeAnswerState } from '../lib/practice-answer-types';
import type { QuickReviewAnswerKey } from '../lib/quick-review';

export const submitQuickReviewAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: QuickReviewAnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitPracticeAnswerState> => {
    return submitPracticeAnswer({
        sourceQuestionId,
        selectedAnswer,
        licenseCategoryCode,
        path: theoryApiPaths.quickReviewAnswer.format({ sourceQuestionId }),
        logLabel: 'submitQuickReviewAnswerAction',
    });
};
