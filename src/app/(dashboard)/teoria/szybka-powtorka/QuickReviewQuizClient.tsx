'use client';

import Link from 'next/link';

import { ArrowRight, RotateCcw, Zap } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryAnswerOptions } from '../components/TheoryAnswerOptions';
import { TheoryFeedbackPanel } from '../components/TheoryFeedbackPanel';
import { TheoryQuestionCard } from '../components/TheoryQuestionCard';
import { TheoryQuizError } from '../components/TheoryQuizError';
import { useTheoryQuestionFlow } from '../hooks/useTheoryQuestionFlow';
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

const scopeLabels: Record<QuickReviewQuestion['scope'], string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

const getAnswerLabel = (
    question: QuickReviewQuestion,
    key: QuickReviewAnswerKey | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};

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

    const selectedLabel = getAnswerLabel(currentQuestion, quiz.selectedAnswer);
    const correctLabel = quiz.result
        ? getAnswerLabel(currentQuestion, quiz.result.correctAnswer)
        : null;
    const explanation = quiz.result?.explanation?.trim();
    const categoryLabel =
        categoryLabels[currentQuestion.category] ?? currentQuestion.category;

    return (
        <div className="space-y-4">
            <TheoryQuestionCard
                badges={
                    <>
                        <Badge variant="default" icon={Zap}>
                            Szybka powtórka
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {quiz.progressLabel}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {scopeLabels[currentQuestion.scope]}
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
                title={currentQuestion.text}
                description={
                    <>
                        Krótka powtórka dobiera aktywne błędy, nowe pytania i losowe
                        pytania z banku.
                    </>
                }
            >
                <TheoryAnswerOptions
                    options={currentQuestion.options}
                    selectedAnswer={quiz.selectedAnswer}
                    correctAnswer={quiz.result?.correctAnswer}
                    disabled={!!quiz.result || quiz.isPending}
                    onSelect={quiz.handleSelectAnswer}
                />

                {quiz.error && <TheoryQuizError message={quiz.error} />}

                {quiz.result && (
                    <TheoryFeedbackPanel
                        isCorrect={quiz.result.isCorrect}
                        correctTitle="Dobrze! To pytanie znika z aktualnej powtórki."
                        wrongTitle="Nie tym razem. Pytanie wróci na koniec kolejki."
                        selectedAnswerLabel={selectedLabel}
                        correctAnswerLabel={correctLabel}
                        explanation={explanation}
                        compactAnswers
                    />
                )}

                <div className="flex flex-wrap justify-end gap-2">
                    {!quiz.result ? (
                        <Button onClick={quiz.handleSubmit} disabled={quiz.isPending}>
                            {quiz.isPending ? 'Sprawdzanie...' : 'Sprawdź odpowiedź'}
                        </Button>
                    ) : (
                        <Button onClick={quiz.handleNext}>
                            Dalej
                            <ArrowRight className="size-4" />
                        </Button>
                    )}
                </div>
            </TheoryQuestionCard>
        </div>
    );
};
