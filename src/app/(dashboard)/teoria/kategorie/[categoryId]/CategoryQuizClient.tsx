'use client';

import Link from 'next/link';

import { ArrowRight, RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryPracticeSessionView } from '../../components/TheoryPracticeSessionView';
import { useTheoryQuestionFlow } from '../../hooks/useTheoryQuestionFlow';
import { theoryQuestionScopeLabels } from '../../lib/question-format';
import type {
    AnswerKey,
    TheoryCategoryQuestion,
} from '../../lib/category-questions';
import {
    submitCategoryPracticeAnswerAction,
    type CategoryPracticeAnswerResult,
} from './actions';

interface CategoryQuizClientProps {
    categoryId: string;
    categoryName: string;
    initialQuestions: TheoryCategoryQuestion[];
    loadErrorMessage?: string;
}

const getNextButtonLabel = (result: CategoryPracticeAnswerResult) =>
    result.isCorrect ? (
        <>
            Następne pytanie
            <ArrowRight className="size-4" />
        </>
    ) : (
        <>
            Spróbuj kolejnego
            <RotateCcw className="size-4" />
        </>
    );

export const CategoryQuizClient = ({
    categoryId,
    categoryName,
    initialQuestions,
    loadErrorMessage,
}: CategoryQuizClientProps) => {
    const quiz = useTheoryQuestionFlow<
        TheoryCategoryQuestion,
        AnswerKey,
        CategoryPracticeAnswerResult
    >({
        initialQuestions,
        submitAnswer: (question, selectedAnswer) =>
            submitCategoryPracticeAnswerAction(
                categoryId,
                question.sourceQuestionId,
                selectedAnswer,
            ),
        shouldRemoveQuestion: (result) => result.isCorrect,
    });

    const currentQuestion = quiz.currentQuestion;

    if (!currentQuestion) {
        if (loadErrorMessage) {
            return (
                <Card>
                    <CardHeader>
                        <CardTitle>Nie udało się pobrać pytań.</CardTitle>
                        <CardDescription>{loadErrorMessage}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <Button asChild>
                            <Link href="/teoria">Wróć do teorii</Link>
                        </Button>
                    </CardContent>
                </Card>
            );
        }

        return (
            <Card>
                <CardHeader>
                    <CardTitle>Świetnie, nie ma już pytań do zaliczenia.</CardTitle>
                    <CardDescription>
                        W tej kategorii nie ma aktualnie pytań, które wymagają
                        powtórki. Jeśli odpowiesz błędnie w innym trybie nauki,
                        pytanie może ponownie pojawić się w odpowiedniej kategorii.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    {quiz.hasInitialQuestions && (
                        <Button onClick={quiz.handleRestart} variant="outline">
                            Przećwicz kategorię ponownie
                            <RotateCcw className="size-4" />
                        </Button>
                    )}
                    <Button asChild>
                        <Link href="/teoria">Wróć do teorii</Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <TheoryPracticeSessionView
            question={currentQuestion}
            badges={
                <>
                    <Badge variant="default">{categoryName}</Badge>
                    <Badge variant="default" showIcon={false}>
                        {quiz.progressLabel}
                    </Badge>
                    <Badge variant="default" showIcon={false}>
                        {theoryQuestionScopeLabels[currentQuestion.scope]}
                    </Badge>
                    <Badge variant="default" showIcon={false}>
                        {currentQuestion.points} pkt
                    </Badge>
                    {currentQuestion.topic && (
                        <Badge variant="pending" showIcon={false}>
                            {currentQuestion.topic}
                        </Badge>
                    )}
                </>
            }
            description={
                <>
                    Wybierz odpowiedź i sprawdź wynik. Backend zapisze Twoją
                    odpowiedź jako postęp nauki.
                </>
            }
            selectedAnswer={quiz.selectedAnswer}
            result={quiz.result}
            error={quiz.error}
            isPending={quiz.isPending}
            correctFeedbackTitle="Dobra odpowiedź — pytanie jest zaliczone w tej sesji nauki."
            wrongFeedbackTitle="Jeszcze nie. To pytanie wróci na koniec kolejki i pojawi się w Twoich błędach."
            nextButtonLabel={getNextButtonLabel}
            secondaryAction={
                <Button asChild variant="outline">
                    <Link href="/teoria/twoje-bledy">Twoje błędy</Link>
                </Button>
            }
            actionsClassName="gap-3"
            onSelectAnswer={quiz.handleSelectAnswer}
            onSubmitAnswer={quiz.handleSubmit}
            onNextQuestion={quiz.handleNext}
        />
    );
};
