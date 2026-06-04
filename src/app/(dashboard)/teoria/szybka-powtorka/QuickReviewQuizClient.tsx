'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

import { CheckCircle2, RotateCcw, Trophy, XCircle, Zap } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { calculatePercent, formatPercent } from '@/lib/formatters/number';

import { TheoryAnswerOptions } from '../components/TheoryAnswerOptions';
import { TheoryQuestionCard } from '../components/TheoryQuestionCard';
import { TheoryQuizError } from '../components/TheoryQuizError';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import {
    getTheoryQuestionAnswerLabel,
    theoryQuestionScopeLabels,
} from '../lib/question-format';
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
    licenseCategoryCode: string;
}

interface QuickReviewReviewItem {
    question: QuickReviewQuestion;
    result: QuickReviewAnswerResult;
}

const getResultSummary = (items: QuickReviewReviewItem[]) => {
    const correctAnswers = items.filter((item) => item.result.isCorrect).length;
    const totalAnswers = items.length;
    const score = calculatePercent(correctAnswers, totalAnswers);

    return { correctAnswers, totalAnswers, score };
};

const QuickReviewResultView = ({
    items,
    licenseCategoryCode,
    onRestart,
}: {
    items: QuickReviewReviewItem[];
    licenseCategoryCode: string;
    onRestart: () => void;
}) => {
    const { correctAnswers, totalAnswers, score } = getResultSummary(items);

    return (
        <Card className="rounded-lg shadow-sm">
            <CardHeader className="gap-3">
                <div className="flex items-start gap-3">
                    <BgIcon
                        icon={Trophy}
                        color={score >= 80 ? 'green' : 'yellow'}
                    />
                    <div className="space-y-1">
                        <CardTitle>Wynik szybkiej powtórki</CardTitle>
                        <CardDescription>
                            Sprawdź, które pytania z krótkiego zestawu były
                            poprawne, a które wymagają ponownej powtórki.
                        </CardDescription>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-3">
                    <div className="rounded-lg border p-4">
                        <p className="text-muted-foreground text-sm">
                            Poprawne
                        </p>
                        <p className="text-2xl font-bold tabular-nums">
                            {correctAnswers}/{totalAnswers}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <p className="text-muted-foreground text-sm">Wynik</p>
                        <p className="text-2xl font-bold tabular-nums">
                            {formatPercent(score)}
                        </p>
                    </div>
                    <div className="rounded-lg border p-4">
                        <p className="text-muted-foreground text-sm">Tryb</p>
                        <p className="text-lg font-bold">Skrócony egzamin</p>
                    </div>
                </div>

                <div className="space-y-3">
                    {items.map((item, index) => {
                        const isCorrect = item.result.isCorrect;
                        const Icon = isCorrect ? CheckCircle2 : XCircle;
                        const selectedLabel = getTheoryQuestionAnswerLabel(
                            item.question,
                            item.result.selectedAnswer,
                        );
                        const correctLabel = getTheoryQuestionAnswerLabel(
                            item.question,
                            item.result.correctAnswer,
                        );

                        return (
                            <div
                                key={item.question.sourceQuestionId}
                                className="rounded-lg border p-4"
                            >
                                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                    <div className="flex min-w-0 items-start gap-3">
                                        <BgIcon
                                            icon={Icon}
                                            color={isCorrect ? 'green' : 'red'}
                                            className="size-10 shrink-0"
                                            iconClassName="size-5"
                                        />
                                        <div className="min-w-0 space-y-2">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Badge
                                                    variant={
                                                        isCorrect
                                                            ? 'success'
                                                            : 'destructive'
                                                    }
                                                >
                                                    {isCorrect
                                                        ? 'Poprawna'
                                                        : 'Błędna'}
                                                </Badge>
                                                <Badge showIcon={false}>
                                                    Pytanie {index + 1}/
                                                    {totalAnswers}
                                                </Badge>
                                            </div>
                                            <p className="leading-snug font-bold">
                                                {item.question.text}
                                            </p>
                                            <p className="text-muted-foreground text-sm">
                                                Twoja odpowiedź:{' '}
                                                <strong>{selectedLabel}</strong>
                                                {!isCorrect && (
                                                    <>
                                                        {' '}
                                                        · poprawna:{' '}
                                                        <strong>
                                                            {correctLabel}
                                                        </strong>
                                                    </>
                                                )}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="flex flex-wrap justify-end gap-2">
                    <Button variant="outline" onClick={onRestart}>
                        Uruchom ponownie
                        <RotateCcw className="size-4 shrink-0" />
                    </Button>
                    <Button asChild>
                        <Link
                            href={getTheoryHrefWithLicenseCategory(
                                '/teoria',
                                licenseCategoryCode,
                            )}
                        >
                            Wróć do teorii
                        </Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};

export const QuickReviewQuizClient = ({
    initialQuestions,
    categoryLabels,
    licenseCategoryCode,
}: QuickReviewQuizClientProps) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] =
        useState<QuickReviewAnswerKey | null>(null);
    const [reviewItems, setReviewItems] = useState<QuickReviewReviewItem[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);
    const [isFinished, setIsFinished] = useState(false);

    const currentQuestion = initialQuestions.at(currentIndex) ?? null;
    const progressLabel = useMemo(() => {
        if (!currentQuestion) return 'Brak pytań';
        return `${currentIndex + 1} z ${initialQuestions.length}`;
    }, [currentIndex, currentQuestion, initialQuestions.length]);

    const handleSelectAnswer = (answer: QuickReviewAnswerKey) => {
        if (isPending) return;

        setSelectedAnswer(answer);
        setError(null);
    };

    const handleSubmit = async () => {
        if (!currentQuestion || isPending) return;

        if (!selectedAnswer) {
            setError('Wybierz odpowiedź przed przejściem dalej.');
            return;
        }

        setError(null);
        setIsPending(true);

        const response = await submitQuickReviewAnswerAction(
            currentQuestion.sourceQuestionId,
            selectedAnswer,
            licenseCategoryCode,
        );

        setIsPending(false);

        if (!response.success) {
            setError(response.message);
            return;
        }

        setReviewItems((previous) => [
            ...previous,
            { question: currentQuestion, result: response.result },
        ]);
        setSelectedAnswer(null);

        if (currentIndex >= initialQuestions.length - 1) {
            setIsFinished(true);
            return;
        }

        setCurrentIndex((index) => index + 1);
    };

    const handleRestart = () => {
        setCurrentIndex(0);
        setSelectedAnswer(null);
        setReviewItems([]);
        setError(null);
        setIsPending(false);
        setIsFinished(false);
    };

    if (isFinished) {
        return (
            <QuickReviewResultView
                items={reviewItems}
                licenseCategoryCode={licenseCategoryCode}
                onRestart={handleRestart}
            />
        );
    }

    if (!currentQuestion) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Brak pytań do szybkiej powtórki.</CardTitle>
                    <CardDescription>
                        Dla wybranej kategorii prawa jazdy nie udało się pobrać
                        zestawu pytań.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link
                            href={getTheoryHrefWithLicenseCategory(
                                '/teoria',
                                licenseCategoryCode,
                            )}
                        >
                            Wróć do teorii
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const categoryLabel =
        categoryLabels[currentQuestion.category] ?? currentQuestion.category;
    const submitLabel =
        currentIndex >= initialQuestions.length - 1
            ? 'Zakończ powtórkę'
            : 'Dalej';

    return (
        <TheoryQuestionCard
            badges={
                <>
                    <Badge variant="secondary" icon={Zap}>
                        Szybka powtórka
                    </Badge>
                    <Badge showIcon={false}>{progressLabel}</Badge>
                    <Badge showIcon={false}>
                        {theoryQuestionScopeLabels[currentQuestion.scope]}
                    </Badge>
                    <Badge showIcon={false}>{currentQuestion.points} pkt</Badge>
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
            description="Odpowiedz na 5 pytań jak w krótkim egzaminie. Wynik i podsumowanie zobaczysz po ostatnim pytaniu."
            media={currentQuestion.media}
        >
            <TheoryAnswerOptions
                options={currentQuestion.options}
                selectedAnswer={selectedAnswer}
                disabled={isPending}
                onSelect={handleSelectAnswer}
            />

            {error && <TheoryQuizError message={error} />}

            <div className="flex flex-wrap justify-end gap-2">
                <Button onClick={handleSubmit} disabled={isPending}>
                    {isPending ? 'Zapisywanie...' : submitLabel}
                </Button>
            </div>
        </TheoryQuestionCard>
    );
};
