export type PracticeAnswerKey = 'TAK' | 'NIE' | 'A' | 'B' | 'C';

export interface PracticeAnswerResult {
    sourceQuestionId: string;
    selectedAnswer: PracticeAnswerKey;
    isCorrect: boolean;
    correctAnswer: PracticeAnswerKey;
    explanation: string | null;
    answeredAt: string;
    resolved: boolean;
}

export type SubmitPracticeAnswerState =
    | { success: true; result: PracticeAnswerResult }
    | { success: false; message: string };
