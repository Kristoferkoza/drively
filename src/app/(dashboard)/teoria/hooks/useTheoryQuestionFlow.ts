'use client';

import { useMemo, useState } from 'react';

interface TheoryQuestionFlowQuestion {
    sourceQuestionId: string;
}

interface TheoryQuestionFlowResult {
    isCorrect: boolean;
}

type SubmitTheoryAnswerState<TResult extends TheoryQuestionFlowResult> =
    | { success: true; result: TResult }
    | { success: false; message: string };

interface UseTheoryQuestionFlowOptions<
    TQuestion extends TheoryQuestionFlowQuestion,
    TAnswer extends string,
    TResult extends TheoryQuestionFlowResult,
> {
    initialQuestions: TQuestion[];
    submitAnswer: (
        question: TQuestion,
        selectedAnswer: TAnswer,
    ) => Promise<SubmitTheoryAnswerState<TResult>>;
    shouldRemoveQuestion: (result: TResult) => boolean;
}

/**
 * Shared state machine for learning modes where the user answers one theory
 * question at a time. Correct/resolved questions leave the queue, while failed
 * questions move to the end so they can be repeated in the same session.
 */
export const useTheoryQuestionFlow = <
    TQuestion extends TheoryQuestionFlowQuestion,
    TAnswer extends string,
    TResult extends TheoryQuestionFlowResult,
>({
    initialQuestions,
    submitAnswer,
    shouldRemoveQuestion,
}: UseTheoryQuestionFlowOptions<TQuestion, TAnswer, TResult>) => {
    const [questions, setQuestions] = useState(initialQuestions);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<TAnswer | null>(null);
    const [result, setResult] = useState<TResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const currentQuestion = questions.at(currentIndex) ?? null;
    const progressLabel = useMemo(() => {
        if (!currentQuestion) return 'Brak pytań';
        return `${currentIndex + 1} z ${questions.length}`;
    }, [currentIndex, currentQuestion, questions.length]);

    const handleSelectAnswer = (answer: TAnswer) => {
        if (result || isPending) return;

        setSelectedAnswer(answer);
        setError(null);
    };

    const handleSubmit = async () => {
        if (!currentQuestion || result || isPending) return;

        if (!selectedAnswer) {
            setError('Wybierz odpowiedź przed sprawdzeniem pytania.');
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

        setResult(response.result);
    };

    const handleNext = () => {
        if (!currentQuestion || !result) return;

        setQuestions((previous) => {
            if (shouldRemoveQuestion(result)) {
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
        setError(null);
    };

    return {
        currentQuestion,
        progressLabel,
        selectedAnswer,
        result,
        error,
        isPending,
        hasInitialQuestions: initialQuestions.length > 0,
        handleSelectAnswer,
        handleSubmit,
        handleNext,
        handleRestart,
    };
};
