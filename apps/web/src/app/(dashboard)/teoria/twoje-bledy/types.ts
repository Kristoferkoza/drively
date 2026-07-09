import type { PracticeAnswerResult } from '../lib/practice-answer-types';

export type MistakeAnswerResult = PracticeAnswerResult;

export type SubmitMistakeAnswerState =
    | { success: true; result: MistakeAnswerResult }
    | { success: false; message: string };
