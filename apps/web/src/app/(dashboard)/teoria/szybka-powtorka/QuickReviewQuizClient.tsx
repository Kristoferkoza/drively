'use client';

import Link from 'next/link';

import { Zap } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { theoryRoutes } from '@/lib/routes';

import { TheoryPracticeEmptyState } from '../components/TheoryPracticeEmptyState';
import { TheoryPracticeResultSummary } from '../components/TheoryPracticeResultSummary';
import { TheoryPracticeSessionView } from '../components/TheoryPracticeSessionView';
import { useTheoryPracticeFlow } from '../hooks/use-theory-practice-flow';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { PracticeAnswerResult } from '../lib/practice-answer-types';
import { theoryQuestionScopeLabels } from '../lib/question-format';
import type {
    QuickReviewAnswerKey,
    QuickReviewQuestion,
} from '../lib/quick-review';
import { submitQuickReviewAnswerAction } from './actions';

interface QuickReviewQuizClientProps {
    initialQuestions: QuickReviewQuestion[];
    categoryLabels: Record<string, string>;
    licenseCategoryCode: string;
}

export const QuickReviewQuizClient = ({
    initialQuestions,
    categoryLabels,
    licenseCategoryCode,
}: QuickReviewQuizClientProps) => {
    const quiz = useTheoryPracticeFlow<
        QuickReviewQuestion,
        QuickReviewAnswerKey,
        PracticeAnswerResult
    >({
        initialQuestions,
        mode: { type: 'summary' },
        submitAnswer: (question, selectedAnswer) =>
            submitQuickReviewAnswerAction(
                question.sourceQuestionId,
                selectedAnswer,
                licenseCategoryCode,
            ),
        missingAnswerMessage: 'Wybierz odpowiedź przed przejściem dalej.',
    });

    const currentQuestion = quiz.currentQuestion;
    const backToTheoryHref = getTheoryHrefWithLicenseCategory(
        theoryRoutes.dashboard.format(),
        licenseCategoryCode,
    );

    if (quiz.isFinished) {
        return (
            <TheoryPracticeResultSummary
                title="Wynik szybkiej powtórki"
                description="Sprawdź, które pytania z krótkiego zestawu były poprawne, a które wymagają ponownej powtórki."
                modeLabel="Szybka powtórka"
                items={quiz.reviewItems}
                backHref={backToTheoryHref}
                fixMistakesHref={getTheoryHrefWithLicenseCategory(
                    theoryRoutes.mistakes.format(),
                    licenseCategoryCode,
                )}
                onRestart={quiz.handleRestart}
            />
        );
    }

    if (!currentQuestion) {
        return (
            <TheoryPracticeEmptyState
                title="Brak pytań do szybkiej powtórki."
                description="Dla wybranej kategorii prawa jazdy nie udało się pobrać zestawu pytań."
                actions={
                    <Button asChild>
                        <Link href={backToTheoryHref}>Wróć do teorii</Link>
                    </Button>
                }
            />
        );
    }

    const categoryLabel =
        categoryLabels[currentQuestion.category] ?? currentQuestion.category;
    const submitLabel =
        quiz.reviewItems.length >= initialQuestions.length - 1
            ? 'Zakończ powtórkę'
            : 'Dalej';

    return (
        <TheoryPracticeSessionView
            question={currentQuestion}
            badges={
                <>
                    <Badge variant="secondary" icon={Zap}>
                        Szybka powtórka
                    </Badge>
                    <Badge showIcon={false}>{quiz.progressLabel}</Badge>
                    <Badge showIcon={false}>
                        {theoryQuestionScopeLabels[currentQuestion.scope]}
                    </Badge>
                    <Badge showIcon={false}>{currentQuestion.points} pkt</Badge>
                    <Badge variant="pending">{categoryLabel}</Badge>
                    {currentQuestion.topic && (
                        <Badge variant="pending">{currentQuestion.topic}</Badge>
                    )}
                </>
            }
            description="Odpowiedz na 5 pytań jak w krótkim egzaminie. Wynik i podsumowanie zobaczysz po ostatnim pytaniu."
            selectedAnswer={quiz.selectedAnswer}
            result={quiz.result}
            error={quiz.error}
            isPending={quiz.isPending}
            correctFeedbackTitle="Dobra odpowiedź."
            wrongFeedbackTitle="Jeszcze nie."
            submitButtonLabel={submitLabel}
            pendingSubmitButtonLabel="Zapisywanie..."
            onSelectAnswer={quiz.handleSelectAnswer}
            onSubmitAnswer={quiz.handleSubmit}
            onNextQuestion={quiz.handleNext}
        />
    );
};
