import type { PracticeAnswerResult } from '../../lib/practice-answer-types';

export type CategoryPracticeAnswerResult = PracticeAnswerResult;

export type SubmitCategoryPracticeAnswerState =
    | { success: true; result: CategoryPracticeAnswerResult }
    | { success: false; message: string };
