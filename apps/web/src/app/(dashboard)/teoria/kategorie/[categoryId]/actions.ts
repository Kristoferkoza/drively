'use server';

import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from '../../lib/categories';
import type { AnswerKey } from '../../lib/category-questions';
import { submitPracticeAnswer } from '../../lib/practice-answer-actions';
import type { SubmitPracticeAnswerState } from '../../lib/practice-answer-types';

// The orchestration lives one file over, in `submitPracticeAnswer`, which
// runs every practice answer through the mutation helper.
export const submitCategoryPracticeAnswerAction = async (
    categoryId: string,
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitPracticeAnswerState> => {
    const categoryResult = theoryModuleIdSchema.safeParse(categoryId);
    if (!categoryResult.success) {
        return { success: false, message: INVALID_DATA_MESSAGE };
    }

    return submitPracticeAnswer({
        sourceQuestionId,
        selectedAnswer,
        licenseCategoryCode,
        path: theoryApiPaths.categoryQuestionAnswer.format({
            categoryId: categoryResult.data,
            sourceQuestionId,
        }),
        logLabel: 'submitCategoryPracticeAnswerAction',
    });
};
