'use client';

import { useMemo, useState } from 'react';

interface TheoryPracticeFlowQuestion {
    sourceQuestionId: string;
}

interface TheoryPracticeFlowResult {
    isCorrect: boolean;
}

type SubmitTheoryPracticeAnswerState<TResult extends TheoryPracticeFlowResult> =
    | { success: true; result: TResult }
    | { success: false; message: string };

type TheoryPracticeFlowMode<TResult extends TheoryPracticeFlowResult> =
    | {
          type: 'feedback';
          shouldRemoveQuestion: (result: TResult) => boolean;
      }
    | { type: 'summary' };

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

export interface TheoryPracticeReviewItem<
    TQuestion extends TheoryPracticeFlowQuestion,
    TResult extends TheoryPracticeFlowResult,
> {
    question: TQuestion;
    result: TResult;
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
    const progressLabel = useMemo(() => {
        if (!currentQuestion) return 'Brak pytań';
        return `${currentIndex + 1} z ${questions.length}`;
    }, [currentIndex, currentQuestion, questions.length]);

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
            if (mode.shouldRemoveQuestion(result)) {
                const nextQuestions = previous.filter(
                    (question) =>
                        question.sourceQuestionId !==
                        currentQuestion.sourceQuestionId,
                );
                setCurrentIndex((index) =>
                    Math.min(index, Math.max(nextQuestions.length - 1, 0)),
                );
                return nextQuestions;
            }

            if (previous.length <= 1) return previous;

            const remaining = previous.filter(
                (_, index) => index !== currentIndex,
            );
            const nextQuestions = [...remaining, currentQuestion];
            setCurrentIndex((index) =>
                Math.min(index, nextQuestions.length - 1),
            );
            return nextQuestions;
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
