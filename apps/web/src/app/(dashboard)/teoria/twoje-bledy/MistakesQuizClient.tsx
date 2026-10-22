'use client';

import Link from 'next/link';

import { SectionHeader } from '@/components/SectionHeader';
import { Button } from '@/components/ui/button';

import { formatDateTime } from '@/lib/formatters/date';
import { theoryRoutes } from '@/lib/routes';

import { ExamStartButton } from '../components/ExamStartButton';
import { TheoryPracticeEmptyState } from '../components/TheoryPracticeEmptyState';
import { TheoryPracticeSessionView } from '../components/TheoryPracticeSessionView';
import { TheoryQuestionBadges } from '../components/TheoryQuestionBadges';
import { getMistakesQuizHeading } from '../hooks/theory-practice-flow-state';
import { useTheoryPracticeFlow } from '../hooks/use-theory-practice-flow';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { AnswerKey, MistakeQuestion } from '../lib/mistakes';
import type { PracticeAnswerResult } from '../lib/schemas';
import { submitMistakeAnswerAction } from './actions';

interface MistakesQuizClientProps {
    initialMistakes: MistakeQuestion[];
    /** Mistakes the backend left out of this quiz, counted from the summary. */
    mistakesBeyondQuiz: number;
    licenseCategoryCode: string;
    canCreateExamSession: boolean;
}

const shouldRemoveQuestion = (result: PracticeAnswerResult) => result.resolved;

export const MistakesQuizClient = ({
    initialMistakes,
    mistakesBeyondQuiz,
    licenseCategoryCode,
    canCreateExamSession,
}: MistakesQuizClientProps) => {
    const quiz = useTheoryPracticeFlow<
        MistakeQuestion,
        AnswerKey,
        PracticeAnswerResult
    >({
        initialQuestions: initialMistakes,
        mode: { type: 'feedback', shouldRemoveQuestion },
        submitAnswer: (question, selectedAnswer) =>
            submitMistakeAnswerAction(
                question.sourceQuestionId,
                selectedAnswer,
                licenseCategoryCode,
            ),
    });

    const currentQuestion = quiz.currentQuestion;
    const theoryHref = getTheoryHrefWithLicenseCategory(
        theoryRoutes.dashboard.format(),
        licenseCategoryCode,
    );
    const trialExamHref = getTheoryHrefWithLicenseCategory(
        theoryRoutes.exam.format(),
        licenseCategoryCode,
    );

    const heading = (
        <SectionHeader
            label={getMistakesQuizHeading(
                quiz.totalQuestions,
                mistakesBeyondQuiz,
            )}
        />
    );

    if (!currentQuestion) {
        return (
            <section className="space-y-3">
                {heading}
                <TheoryPracticeEmptyState
                    title="Nie masz aktualnych błędów do powtórzenia."
                    description="Pytania znikają z tej listy, gdy odpowiesz na nie poprawnie w quizie albo w kolejnym egzaminie próbnym."
                    actions={
                        <>
                            <ExamStartButton
                                href={trialExamHref}
                                canCreateExamSession={canCreateExamSession}
                            />
                            <Button asChild variant="outline">
                                <Link href={theoryHref}>Wróć do teorii</Link>
                            </Button>
                        </>
                    }
                />
            </section>
        );
    }

    return (
        <section className="space-y-3">
            {heading}
            <TheoryPracticeSessionView
                question={currentQuestion}
                badges={
                    <TheoryQuestionBadges
                        progressLabel={quiz.progressLabel}
                        scope={currentQuestion.scope}
                        points={currentQuestion.points}
                    />
                }
                description={
                    <>
                        Ostatni błąd:{' '}
                        {formatDateTime(currentQuestion.lastAnsweredAt, {
                            fallback: 'Nieznana data',
                        })}
                    </>
                }
                selectedAnswer={quiz.selectedAnswer}
                result={quiz.result}
                error={quiz.error}
                isPending={quiz.isPending}
                correctFeedbackTitle="Dobra odpowiedź. Pytanie znika z Twoich błędów."
                wrongFeedbackTitle="Jeszcze nie. To pytanie zostaje w Twoich błędach."
                shouldRemoveQuestion={shouldRemoveQuestion}
                onSelectAnswer={quiz.handleSelectAnswer}
                onSubmitAnswer={quiz.handleSubmit}
                onNextQuestion={quiz.handleNext}
            />
        </section>
    );
};
