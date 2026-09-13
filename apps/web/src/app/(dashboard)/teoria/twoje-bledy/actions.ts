'use server';

import { theoryApiPaths } from '@/server/api-paths/theory';

import type { AnswerKey } from '../lib/mistakes';
import { submitPracticeAnswer } from '../lib/practice-answer-actions';
import type { SubmitPracticeAnswerState } from '../lib/practice-answer-types';

// The orchestration lives one file over, in `submitPracticeAnswer`, which
// runs every practice answer through the mutation helper.
export const submitMistakeAnswerAction = async (
    sourceQuestionId: string,
    selectedAnswer: AnswerKey,
    licenseCategoryCode: string,
): Promise<SubmitPracticeAnswerState> => {
    return submitPracticeAnswer({
        sourceQuestionId,
        selectedAnswer,
        licenseCategoryCode,
        path: theoryApiPaths.mistakeAnswer.format({ sourceQuestionId }),
        logLabel: 'submitMistakeAnswerAction',
    });
};
