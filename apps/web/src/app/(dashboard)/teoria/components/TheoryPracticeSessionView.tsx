'use client';

import type { ReactNode } from 'react';

import { ArrowRight } from 'lucide-react';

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
import { TheoryQuizError } from './TheoryQuizError';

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
    compactFeedbackAnswers?: boolean;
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

/**
 * Shared presentation shell for non-timed theory practice modes. It keeps the
 * question card, answer options, feedback, errors and primary actions aligned
 * across quick review, mistakes and category practice.
 */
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
    compactFeedbackAnswers = false,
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
                onSelect={onSelectAnswer}
            />

            {error && <TheoryQuizError message={error} />}

            {result && (
                <TheoryFeedbackPanel
                    isCorrect={result.isCorrect}
                    correctTitle={correctFeedbackTitle}
                    wrongTitle={wrongFeedbackTitle}
                    selectedAnswerKey={
                        compactFeedbackAnswers
                            ? undefined
                            : result.selectedAnswer
                    }
                    selectedAnswerLabel={selectedLabel}
                    correctAnswerKey={
                        compactFeedbackAnswers
                            ? undefined
                            : result.correctAnswer
                    }
                    correctAnswerLabel={correctLabel}
                    explanation={explanation}
                    compactAnswers={compactFeedbackAnswers}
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
