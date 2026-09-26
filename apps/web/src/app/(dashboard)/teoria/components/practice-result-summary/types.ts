import type { ReactNode } from 'react';

export interface TheoryPracticeResultQuestion<TAnswer extends string> {
    sourceQuestionId: string;
    text: string;
    options: Array<{
        key: TAnswer;
        label: string;
    }>;
}

export interface TheoryPracticeResult<TAnswer extends string> {
    isCorrect: boolean;
    selectedAnswer: TAnswer;
    correctAnswer: TAnswer;
}

export interface TheoryPracticeResultSummaryItem<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    question: TQuestion;
    result: TResult;
}

export interface TheoryPracticeResultSummaryProps<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    title: string;
    description: ReactNode;
    modeLabel: string;
    items: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>[];
    backHref: string;
    /** Where the wrong answers can be practised again; offered only when there are some. */
    fixMistakesHref?: string;
    backLabel?: string;
    restartLabel?: string;
    onRestart: () => void;
}
