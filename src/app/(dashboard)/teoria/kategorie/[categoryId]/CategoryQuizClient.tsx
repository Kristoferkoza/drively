'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';

import {
    ArrowRight,
    BookOpenCheck,
    CheckCircle2,
    RotateCcw,
    XCircle,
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
import { safeGet } from '@/utils/safeGet';

import type {
    AnswerKey,
    TheoryCategoryQuestion,
} from '../../lib/category-questions';
import type { CategoryPracticeAnswerResult } from './actions';
import { submitCategoryPracticeAnswerAction } from './actions';

interface CategoryQuizClientProps {
    categoryId: string;
    categoryName: string;
    initialQuestions: TheoryCategoryQuestion[];
    loadErrorMessage?: string;
}

const scopeLabels: Record<TheoryCategoryQuestion['scope'], string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

const getAnswerLabel = (
    question: TheoryCategoryQuestion,
    key: AnswerKey | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};

export const CategoryQuizClient = ({
    categoryId,
    categoryName,
    initialQuestions,
    loadErrorMessage,
}: CategoryQuizClientProps) => {
    const [questions, setQuestions] = useState(initialQuestions);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<AnswerKey | null>(
        null,
    );
    const [result, setResult] = useState<CategoryPracticeAnswerResult | null>(
        null,
    );
    const [error, setError] = useState<string | null>(null);
    const [isPending, setIsPending] = useState(false);

    const currentQuestion = safeGet(questions, currentIndex);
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

        const response = await submitCategoryPracticeAnswerAction(
            categoryId,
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

            const remaining = previous.filter(
                (_, index) => index !== currentIndex,
            );
            const nextQuestions = [...remaining, currentQuestion];
            setCurrentIndex((index) =>
                Math.min(index, nextQuestions.length - 1),
            );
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
                    {initialQuestions.length > 0 && (
                        <Button onClick={handleRestart} variant="outline">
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

    const selectedLabel = getAnswerLabel(currentQuestion, selectedAnswer);
    const correctLabel = result
        ? getAnswerLabel(currentQuestion, result.correctAnswer)
        : null;
    const explanation = result?.explanation?.trim();

    return (
        <div className="space-y-4">
            <Card>
                <CardHeader className="gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="default">{categoryName}</Badge>
                        <Badge variant="default" showIcon={false}>
                            {progressLabel}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {scopeLabels[currentQuestion.scope]}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {currentQuestion.points} pkt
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
                            Wybierz odpowiedź i sprawdź wynik. Backend zapisze
                            Twoją odpowiedź jako postęp nauki.
                        </CardDescription>
                    </div>
                </CardHeader>

                <CardContent className="space-y-4">
                    <div className="grid gap-2">
                        {currentQuestion.options.map((option) => {
                            const isSelected = selectedAnswer === option.key;
                            const isCorrect =
                                result?.correctAnswer === option.key;
                            const isWrongSelection =
                                result && isSelected && !isCorrect;

                            return (
                                <button
                                    key={option.key}
                                    type="button"
                                    className={cn(
                                        'rounded-lg border p-3 text-left text-sm transition-colors',
                                        !result && 'hover:bg-muted/70',
                                        isSelected &&
                                            !result &&
                                            'border-primary bg-primary/5',
                                        isCorrect &&
                                            'border-green-600 bg-green-50',
                                        isWrongSelection &&
                                            'border-red-600 bg-red-50',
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
                                        <p className="font-bold">
                                            {result.isCorrect
                                                ? 'Dobra odpowiedź — pytanie jest zaliczone w tej sesji nauki.'
                                                : 'Jeszcze nie. To pytanie wróci na koniec kolejki i pojawi się w Twoich błędach.'}
                                        </p>
                                        <p>
                                            Twoja odpowiedź:{' '}
                                            {result.selectedAnswer} —{' '}
                                            {selectedLabel}
                                        </p>
                                        <p>
                                            Poprawna odpowiedź:{' '}
                                            {result.correctAnswer} —{' '}
                                            {correctLabel}
                                        </p>
                                    </div>

                                    {explanation && (
                                        <div>
                                            <p className="font-bold">
                                                Wyjaśnienie
                                            </p>
                                            <p>{explanation}</p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    )}

                    <div className="flex flex-wrap gap-3">
                        {!result ? (
                            <Button onClick={handleSubmit} disabled={isPending}>
                                {isPending
                                    ? 'Sprawdzanie...'
                                    : 'Sprawdź odpowiedź'}
                            </Button>
                        ) : (
                            <Button onClick={handleNext}>
                                {result.isCorrect ? (
                                    <>
                                        Następne pytanie
                                        <ArrowRight className="size-4" />
                                    </>
                                ) : (
                                    <>
                                        Spróbuj kolejnego
                                        <RotateCcw className="size-4" />
                                    </>
                                )}
                            </Button>
                        )}

                        <Button asChild variant="outline">
                            <Link href="/teoria/twoje-bledy">Twoje błędy</Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="flex items-start gap-3">
                    <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                        <BookOpenCheck className="size-5" />
                    </div>
                    <div>
                        <p className="font-bold">
                            Jak działa nauka z kategorii?
                        </p>
                        <p className="text-muted-foreground text-sm">
                            Uczysz się tylko pytań z wybranej kategorii.
                            Poprawna odpowiedź zapisuje postęp, a błędna
                            odpowiedź zostaje zapisana jako aktywny błąd do
                            powtórzenia.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
