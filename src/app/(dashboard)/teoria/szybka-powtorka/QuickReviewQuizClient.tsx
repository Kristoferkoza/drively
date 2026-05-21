'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import {
    ArrowRight,
    CheckCircle2,
    RotateCcw,
    XCircle,
    Zap,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { cn } from '@/lib/cn';

import type { QuickReviewAnswerResult } from './actions';
import { submitQuickReviewAnswerAction } from './actions';
import type {
    QuickReviewAnswerKey,
    QuickReviewQuestion,
} from '../lib/quick-review';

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
    const [questions, setQuestions] = useState(initialQuestions);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] =
        useState<QuickReviewAnswerKey | null>(null);
    const [result, setResult] = useState<QuickReviewAnswerResult | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const currentQuestion =
        questions.find((_, index) => index === currentIndex) ?? null;
    const progressLabel = useMemo(() => {
        if (!currentQuestion) return 'Brak pytań';
        return `${currentIndex + 1} z ${questions.length}`;
    }, [currentIndex, currentQuestion, questions.length]);

    const handleSubmit = async () => {
        if (!currentQuestion || result || isPending) return;

        if (!selectedAnswer) {
            setError('Wybierz odpowiedź przed sprawdzeniem pytania.');
            return;
        }

        setError(null);
        setIsPending(true);

        const response = await submitQuickReviewAnswerAction(
            currentQuestion.sourceQuestionId,
            selectedAnswer,
        );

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
            if (result.isCorrect) {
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

            const remaining = previous.filter((_, index) => index !== currentIndex);
            const nextQuestions = [...remaining, currentQuestion];
            setCurrentIndex((index) => Math.min(index, nextQuestions.length - 1));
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
                    {initialQuestions.length > 0 && (
                        <Button onClick={handleRestart} variant="outline">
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

    const selectedLabel = getAnswerLabel(currentQuestion, selectedAnswer);
    const correctLabel = result
        ? getAnswerLabel(currentQuestion, result.correctAnswer)
        : null;
    const explanation = result?.explanation?.trim();
    const categoryLabel =
        categoryLabels[currentQuestion.category] ?? currentQuestion.category;

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader className="gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default" icon={Zap}>
                            Szybka powtórka
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {progressLabel}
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
                    </div>

                    <div className="space-y-1">
                        <CardTitle className="leading-snug">
                            {currentQuestion.text}
                        </CardTitle>
                        <CardDescription>
                            Krótka powtórka dobiera aktywne błędy, nowe pytania i
                            losowe pytania z banku.
                        </CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="space-y-4">
                    <div className="grid gap-2">
                        {currentQuestion.options.map((option) => {
                            const isSelected = selectedAnswer === option.key;
                            const isCorrect = result?.correctAnswer === option.key;
                            const isWrongSelection =
                                result && isSelected && !isCorrect;

                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    className={cn(
                                        'rounded-lg border p-3 text-left text-sm transition-colors',
                                        !result && 'hover:bg-muted/70',
                                        isSelected && !result && 'border-primary bg-primary/5',
                                        isCorrect && 'border-green-600 bg-green-50',
                                        isWrongSelection && 'border-red-600 bg-red-50',
                                    )}
                                    disabled={!!result || isPending}
                                    onClick={() => {
                                        setSelectedAnswer(option.key);
                                        setError(null);
                                    }}
                                >
                                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                                        <div className="flex gap-3">
                                            <span className="bg-muted text-muted-foreground flex size-7 shrink-0 items-center justify-center rounded-md font-bold">
                                                {option.key}
                                            </span>
                                            <p>{option.label}</p>
                                        </div>

                                        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                                            {isWrongSelection && (
                                                <Badge
                                                    variant="destructive"
                                                    icon={XCircle}
                                                >
                                                    Twoja odpowiedź
                                                </Badge>
                                            )}
                                            {isCorrect && (
                                                <Badge
                                                    variant="success"
                                                    icon={CheckCircle2}
                                                >
                                                    Poprawna
                                                </Badge>
                                            )}
                                        </div>
                                    </div>
                                </button>
                            );
                        })}
                    </div>

                    {error && (
                        <div className="border-destructive/40 bg-destructive/5 text-destructive rounded-lg border p-3 text-sm">
                            {error}
                        </div>
                    )}

                    {result && (
                        <div
                            className={cn(
                                'rounded-lg border p-3 text-sm',
                                result.isCorrect
                                    ? 'border-green-600 bg-green-50'
                                    : 'border-red-600 bg-red-50',
                            )}
                        >
                            <div className="flex items-start gap-3">
                                {result.isCorrect ? (
                                    <CheckCircle2 className="mt-0.5 size-5 text-green-700" />
                                ) : (
                                    <XCircle className="mt-0.5 size-5 text-red-700" />
                                )}
                                <div className="space-y-2">
                                    <div>
                                        <p className="font-semibold">
                                            {result.isCorrect
                                                ? 'Dobrze! To pytanie znika z aktualnej powtórki.'
                                                : 'Nie tym razem. Pytanie wróci na koniec kolejki.'}
                                        </p>
                                        <p>
                                            Twoja odpowiedź: <b>{selectedLabel}</b>
                                        </p>
                                        <p>
                                            Poprawna odpowiedź: <b>{correctLabel}</b>
                                        </p>
                                    </div>

                                    {explanation && (
                                        <p className="text-muted-foreground">
                                            {explanation}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap justify-end gap-2">
                        {!result ? (
                            <Button onClick={handleSubmit} disabled={isPending}>
                                {isPending ? 'Sprawdzanie...' : 'Sprawdź odpowiedź'}
                            </Button>
                        ) : (
                            <Button onClick={handleNext}>
                                Dalej
                                <ArrowRight className="size-4" />
                            </Button>
                        )}
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
