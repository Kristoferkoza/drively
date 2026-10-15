'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

import { ArrowRight } from 'lucide-react';

import { FieldErrorMessage } from '@/components/FieldErrorMessage';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import type { TheoryQuestionMedia } from '../lib/media';
import { getTheoryQuestionAnswerLabel } from '../lib/question-format';
import {
    TheoryAnswerOptions,
    type TheoryAnswerOption,
} from './TheoryAnswerOptions';
import { TheoryFeedbackPanel } from './TheoryFeedbackPanel';
import { TheoryQuestionCard } from './TheoryQuestionCard';

interface TheoryPracticeQuestion<TAnswer extends string> {
    text: string;
    options: TheoryAnswerOption<TAnswer>[];
    media?: TheoryQuestionMedia | null;
}

interface TheoryPracticeResult<TAnswer extends string> {
    isCorrect: boolean;
    selectedAnswer: TAnswer;
    correctAnswer: TAnswer;
    explanation?: string | null;
}

interface TheoryPracticeSessionViewProps<
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    question: TheoryPracticeQuestion<TAnswer>;
    badges: ReactNode;
    description: ReactNode;
    selectedAnswer: TAnswer | null;
    result: TResult | null;
    error: string | null;
    isPending: boolean;
    correctFeedbackTitle: string;
    wrongFeedbackTitle: string;
    submitButtonLabel?: string;
    pendingSubmitButtonLabel?: string;
    nextButtonLabel?: ReactNode | ((result: TResult) => ReactNode);
    secondaryAction?: ReactNode;
    actionsClassName?: string;
    onSelectAnswer: (answer: TAnswer) => void;
    onSubmitAnswer: () => void;
    onNextQuestion: () => void;
}

const getNextButtonContent = <TResult,>(
    result: TResult,
    nextButtonLabel?: ReactNode | ((result: TResult) => ReactNode),
) => {
    if (typeof nextButtonLabel === 'function') return nextButtonLabel(result);

    return (
        nextButtonLabel ?? (
            <>
                Dalej
                <ArrowRight className="size-4 shrink-0" />
            </>
        )
    );
};

/** Keeps quick review, mistakes and category practice aligned in one shell. */
export const TheoryPracticeSessionView = <
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>({
    question,
    badges,
    description,
    selectedAnswer,
    result,
    error,
    isPending,
    correctFeedbackTitle,
    wrongFeedbackTitle,
    submitButtonLabel = 'Sprawdź odpowiedź',
    pendingSubmitButtonLabel = 'Sprawdzanie...',
    nextButtonLabel,
    secondaryAction,
    actionsClassName = 'justify-end gap-2',
    onSelectAnswer,
    onSubmitAnswer,
    onNextQuestion,
}: TheoryPracticeSessionViewProps<TAnswer, TResult>) => {
    const submittedAnswer = result?.selectedAnswer ?? selectedAnswer;
    const selectedLabel = getTheoryQuestionAnswerLabel(
        question,
        submittedAnswer,
    );
    const correctLabel = result
        ? getTheoryQuestionAnswerLabel(question, result.correctAnswer)
        : null;
    const explanation = result?.explanation?.trim();
    const answersRef = useRef<HTMLDivElement>(null);
    const errorId = useId();

    // With no answer chosen the only possible error is the missing answer, so focus goes to the first option.
    useEffect(() => {
        if (error && !selectedAnswer)
            answersRef.current?.querySelector('button')?.focus();
    }, [error, selectedAnswer]);

    return (
        <TheoryQuestionCard
            badges={badges}
            title={question.text}
            description={description}
            media={question.media}
        >
            <TheoryAnswerOptions
                options={question.options}
                selectedAnswer={selectedAnswer}
                correctAnswer={result?.correctAnswer}
                disabled={!!result || isPending}
                describedBy={error ? errorId : undefined}
                ref={answersRef}
                onSelect={onSelectAnswer}
            />

            {/* Pulled into the gap above the button, so the reserved line adds about its own height, not a second gap. */}
            {!result && (
                <FieldErrorMessage
                    id={errorId}
                    message={error}
                    className="-mt-3 mb-2 sm:-mt-4"
                />
            )}

            {result && (
                <TheoryFeedbackPanel
                    isCorrect={result.isCorrect}
                    correctTitle={correctFeedbackTitle}
                    wrongTitle={wrongFeedbackTitle}
                    selectedAnswerKey={result.selectedAnswer}
                    selectedAnswerLabel={selectedLabel}
                    correctAnswerKey={result.correctAnswer}
                    correctAnswerLabel={correctLabel}
                    explanation={explanation}
                />
            )}

            <div className={cn('flex flex-wrap', actionsClassName)}>
                {!result ? (
                    <Button onClick={onSubmitAnswer} disabled={isPending}>
                        {isPending
                            ? pendingSubmitButtonLabel
                            : submitButtonLabel}
                    </Button>
                ) : (
                    <Button onClick={onNextQuestion}>
                        {getNextButtonContent(result, nextButtonLabel)}
                    </Button>
                )}

                {secondaryAction}
            </div>
        </TheoryQuestionCard>
    );
};
