'use client';

import Link from 'next/link';

import { ArrowRight, RotateCcw } from 'lucide-react';

import { Button } from '@/components/ui/button';

import { theoryRoutes } from '@/lib/routes';

import { TheoryPracticeEmptyState } from '../../components/TheoryPracticeEmptyState';
import { TheoryPracticeSessionView } from '../../components/TheoryPracticeSessionView';
import { TheoryQuestionBadges } from '../../components/TheoryQuestionBadges';
import { useTheoryPracticeFlow } from '../../hooks/use-theory-practice-flow';
import type {
    AnswerKey,
    TheoryCategoryQuestion,
} from '../../lib/category-questions';
import { getTheoryHrefWithLicenseCategory } from '../../lib/license-category-url';
import type { PracticeAnswerResult } from '../../lib/practice-answer-types';
import { submitCategoryPracticeAnswerAction } from './actions';

interface CategoryQuizClientProps {
    categoryId: string;
    initialQuestions: TheoryCategoryQuestion[];
    loadErrorMessage?: string;
    licenseCategoryCode: string;
    nextCategory: { name: string; href: string } | null;
}

const getNextButtonLabel = (result: PracticeAnswerResult) =>
    result.isCorrect ? (
        <>
            Następne pytanie
            <ArrowRight className="size-4 shrink-0" />
        </>
    ) : (
        <>
            Spróbuj kolejnego
            <RotateCcw className="size-4 shrink-0" />
        </>
    );

export const CategoryQuizClient = ({
    categoryId,
    initialQuestions,
    loadErrorMessage,
    licenseCategoryCode,
    nextCategory,
}: CategoryQuizClientProps) => {
    const quiz = useTheoryPracticeFlow<
        TheoryCategoryQuestion,
        AnswerKey,
        PracticeAnswerResult
    >({
        initialQuestions,
        mode: {
            type: 'feedback',
            shouldRemoveQuestion: (result) => result.isCorrect,
        },
        submitAnswer: (question, selectedAnswer) =>
            submitCategoryPracticeAnswerAction(
                categoryId,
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

    if (!currentQuestion) {
        if (loadErrorMessage) {
            return (
                <TheoryPracticeEmptyState
                    title="Nie udało się pobrać pytań."
                    description={loadErrorMessage}
                    actions={
                        <Button asChild>
                            <Link href={theoryHref}>Wróć do teorii</Link>
                        </Button>
                    }
                />
            );
        }

        return (
            <TheoryPracticeEmptyState
                title="Świetnie, nie ma już pytań do zaliczenia."
                description="W tej kategorii nie ma aktualnie pytań, które wymagają powtórki. Jeśli odpowiesz błędnie w innym trybie nauki, pytanie może ponownie pojawić się w odpowiedniej kategorii."
                actions={
                    <>
                        {quiz.hasInitialQuestions && (
                            <Button
                                onClick={quiz.handleRestart}
                                variant="outline"
                                icon={RotateCcw}
                                iconPosition="end"
                            >
                                Przećwicz kategorię ponownie
                            </Button>
                        )}
                        {nextCategory && (
                            <Button
                                asChild
                                icon={ArrowRight}
                                iconPosition="end"
                            >
                                <Link href={nextCategory.href}>
                                    Następna: {nextCategory.name}
                                </Link>
                            </Button>
                        )}
                        <Button
                            asChild
                            variant={nextCategory ? 'outline' : 'default'}
                        >
                            <Link href={theoryHref}>Wróć do teorii</Link>
                        </Button>
                    </>
                }
            />
        );
    }

    return (
        <TheoryPracticeSessionView
            question={currentQuestion}
            badges={
                <TheoryQuestionBadges
                    progressLabel={quiz.progressLabel}
                    scope={currentQuestion.scope}
                    points={currentQuestion.points}
                    topic={currentQuestion.topic}
                />
            }
            description={
                <>
                    Wybierz odpowiedź i sprawdź wynik. Twój postęp zapisuje się
                    automatycznie.
                </>
            }
            selectedAnswer={quiz.selectedAnswer}
            result={quiz.result}
            error={quiz.error}
            isPending={quiz.isPending}
            correctFeedbackTitle="Dobra odpowiedź - pytanie jest zaliczone w tej sesji nauki."
            wrongFeedbackTitle="Jeszcze nie. To pytanie wróci na koniec kolejki i pojawi się w Twoich błędach."
            nextButtonLabel={getNextButtonLabel}
            secondaryAction={
                <Button asChild variant="outline">
                    <Link
                        href={getTheoryHrefWithLicenseCategory(
                            theoryRoutes.mistakes.format(),
                            licenseCategoryCode,
                        )}
                    >
                        Twoje błędy
                    </Link>
                </Button>
            }
            actionsClassName="gap-3"
            onSelectAnswer={quiz.handleSelectAnswer}
            onSubmitAnswer={quiz.handleSubmit}
            onNextQuestion={quiz.handleNext}
        />
    );
};
