import type { PracticeAnswerResult } from '../lib/practice-answer-types';

export type QuickReviewAnswerResult = PracticeAnswerResult;

export type SubmitQuickReviewAnswerState =
    | { success: true; result: QuickReviewAnswerResult }
    | { success: false; message: string };
