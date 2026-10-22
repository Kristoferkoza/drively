'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import { submitPracticeAnswer } from '../lib/actions';
import type { QuickReviewAnswerKey } from '../lib/quick-review';
import type { SubmitPracticeAnswerState } from '../lib/schemas';

// The orchestration lives one file over, in `submitPracticeAnswer`, which
// runs every practice answer through the mutation helper.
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
