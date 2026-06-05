'use server';

import { INVALID_DATA_MESSAGE } from '@/lib/errors';
import { theoryApiPaths } from '@/server/api-paths/theory';

import { theoryModuleIdSchema } from '../../lib/categories';
import type { AnswerKey } from '../../lib/category-questions';
import {
    submitPracticeAnswer,
    type PracticeAnswerResult,
} from '../../lib/practice-answer-actions';

export type CategoryPracticeAnswerResult = PracticeAnswerResult;

export type SubmitCategoryPracticeAnswerState =
    | { success: true; result: CategoryPracticeAnswerResult }
    | { success: false; message: string };

export const submitCategoryPracticeAnswerAction = async (
    categoryId: string,
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitCategoryPracticeAnswerState> => {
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
