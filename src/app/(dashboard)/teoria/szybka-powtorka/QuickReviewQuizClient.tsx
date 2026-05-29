'use client';

import Link from 'next/link';

import { RotateCcw, Zap } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryPracticeSessionView } from '../components/TheoryPracticeSessionView';
import { useTheoryQuestionFlow } from '../hooks/useTheoryQuestionFlow';
import { theoryQuestionScopeLabels } from '../lib/question-format';
import type {
    QuickReviewAnswerKey,
    QuickReviewQuestion,
} from '../lib/quick-review';
import {
    submitQuickReviewAnswerAction,
    type QuickReviewAnswerResult,
} from './actions';

interface QuickReviewQuizClientProps {
    initialQuestions: QuickReviewQuestion[];
    categoryLabels: Record<string, string>;
}

export const QuickReviewQuizClient = ({
    initialQuestions,
    categoryLabels,
}: QuickReviewQuizClientProps) => {
    const quiz = useTheoryQuestionFlow<
        QuickReviewQuestion,
        QuickReviewAnswerKey,
        QuickReviewAnswerResult
    >({
        initialQuestions,
        submitAnswer: (question, selectedAnswer) =>
            submitQuickReviewAnswerAction(question.sourceQuestionId, selectedAnswer),
        shouldRemoveQuestion: (result) => result.isCorrect,
    });

    const currentQuestion = quiz.currentQuestion;

    if (!currentQuestion) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Powtórka zakończona.</CardTitle>
                    <CardDescription>
                        Poprawne odpowiedzi zapisują postęp nauki. Błędne odpowiedzi
                        trafiają do „Twoich błędów”, żeby można było do nich wrócić.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    {quiz.hasInitialQuestions && (
                        <Button onClick={quiz.handleRestart} variant="outline">
                            Uruchom tę powtórkę ponownie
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

    const categoryLabel =
        categoryLabels[currentQuestion.category] ?? currentQuestion.category;

    return (
        <TheoryPracticeSessionView
            question={currentQuestion}
            badges={
                <>
                    <Badge variant="default" icon={Zap}>
                        Szybka powtórka
                    </Badge>
                    <Badge variant="default" showIcon={false}>
                        {quiz.progressLabel}
                    </Badge>
                    <Badge variant="default" showIcon={false}>
                        {theoryQuestionScopeLabels[currentQuestion.scope]}
                    </Badge>
                    <Badge variant="default" showIcon={false}>
                        {currentQuestion.points} pkt
                    </Badge>
                    <Badge variant="pending" showIcon={false}>
                        {categoryLabel}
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
                    Krótka powtórka dobiera aktywne błędy, nowe pytania i losowe
                    pytania z banku.
                </>
            }
            selectedAnswer={quiz.selectedAnswer}
            result={quiz.result}
            error={quiz.error}
            isPending={quiz.isPending}
            correctFeedbackTitle="Dobrze! To pytanie znika z aktualnej powtórki."
            wrongFeedbackTitle="Nie tym razem. Pytanie wróci na koniec kolejki."
            compactFeedbackAnswers
            onSelectAnswer={quiz.handleSelectAnswer}
            onSubmitAnswer={quiz.handleSubmit}
            onNextQuestion={quiz.handleNext}
        />
    );
};
