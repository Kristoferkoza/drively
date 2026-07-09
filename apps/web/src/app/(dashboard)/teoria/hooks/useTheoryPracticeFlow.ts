'use client';

import { useMemo, useState } from 'react';

import {
    getNextFeedbackQuestions,
    getPracticeProgressLabel,
    type TheoryPracticeFlowMode,
    type TheoryPracticeFlowQuestion,
    type TheoryPracticeFlowResult,
    type TheoryPracticeReviewItem,
} from './theory-practice-flow-state';

type SubmitTheoryPracticeAnswerState<TResult extends TheoryPracticeFlowResult> =
    | { success: true; result: TResult }
    | { success: false; message: string };

interface UseTheoryPracticeFlowOptions<
    TQuestion extends TheoryPracticeFlowQuestion,
    TAnswer extends string,
    TResult extends TheoryPracticeFlowResult,
> {
    initialQuestions: TQuestion[];
    mode: TheoryPracticeFlowMode<TResult>;
    submitAnswer: (
        question: TQuestion,
        selectedAnswer: TAnswer,
    ) => Promise<SubmitTheoryPracticeAnswerState<TResult>>;
    missingAnswerMessage?: string;
}

/**
 * Shared state machine for non-timed theory practice modes. Feedback modes show
 * the backend result after each answer and then update the queue on "next".
 * Summary modes submit answers one by one and show a final review after the
 * last question.
 */
export const useTheoryPracticeFlow = <
    TQuestion extends TheoryPracticeFlowQuestion,
    TAnswer extends string,
    TResult extends TheoryPracticeFlowResult,
>({
    initialQuestions,
    mode,
    submitAnswer,
    missingAnswerMessage = 'Wybierz odpowiedź przed sprawdzeniem pytania.',
}: UseTheoryPracticeFlowOptions<TQuestion, TAnswer, TResult>) => {
    const [questions, setQuestions] = useState(initialQuestions);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<TAnswer | null>(null);
    const [result, setResult] = useState<TResult | null>(null);
    const [reviewItems, setReviewItems] = useState<
        TheoryPracticeReviewItem<TQuestion, TResult>[]
    >([]);
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);
    const [isFinished, setIsFinished] = useState(false);

    const currentQuestion = questions.at(currentIndex) ?? null;
    const progressLabel = useMemo(
        () =>
            getPracticeProgressLabel({
                currentQuestion,
                currentIndex,
                totalQuestions: questions.length,
            }),
        [currentIndex, currentQuestion, questions.length],
    );

    const handleSelectAnswer = (answer: TAnswer) => {
        if (isPending || result) return;

        setSelectedAnswer(answer);
        setError(null);
    };

    const handleSubmit = async () => {
        if (!currentQuestion || isPending || result) return;

        if (!selectedAnswer) {
            setError(missingAnswerMessage);
            return;
        }

        setError(null);
        setIsPending(true);

        const response = await submitAnswer(currentQuestion, selectedAnswer);

        setIsPending(false);

        if (!response.success) {
            setError(response.message);
            return;
        }

        if (mode.type === 'feedback') {
            setResult(response.result);
            return;
        }

        setReviewItems((previous) => [
            ...previous,
            { question: currentQuestion, result: response.result },
        ]);
        setSelectedAnswer(null);

        if (currentIndex >= questions.length - 1) {
            setIsFinished(true);
            return;
        }

        setCurrentIndex((index) => index + 1);
    };

    const handleNext = () => {
        if (mode.type !== 'feedback' || !currentQuestion || !result) return;

        setQuestions((previous) => {
            const nextState = getNextFeedbackQuestions({
                questions: previous,
                currentIndex,
                currentQuestion,
                result,
                shouldRemoveQuestion: mode.shouldRemoveQuestion,
            });

            setCurrentIndex(nextState.currentIndex);
            return nextState.questions;
        });

        setSelectedAnswer(null);
        setResult(null);
        setError(null);
    };

    const handleRestart = () => {
        setQuestions(initialQuestions);
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setResult(null);
        setReviewItems([]);
        setError(null);
        setIsPending(false);
        setIsFinished(false);
    };

    return {
        currentQuestion,
        progressLabel,
        selectedAnswer,
        result,
        reviewItems,
        error,
        isPending,
        isFinished,
        hasInitialQuestions: initialQuestions.length > 0,
        handleSelectAnswer,
        handleSubmit,
        handleNext,
        handleRestart,
    };
};
