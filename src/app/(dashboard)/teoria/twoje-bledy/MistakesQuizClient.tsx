'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    ClipboardList,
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

import type { MistakeAnswerResult } from './actions';
import { submitMistakeAnswerAction } from './actions';
import type { AnswerKey, MistakeQuestion } from '../lib/mistakes';
import { safeGet } from '@/utils/safeGet';

interface MistakesQuizClientProps {
    initialMistakes: MistakeQuestion[];
}

const scopeLabels: Record<MistakeQuestion['scope'], string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

const formatDate = (value?: string): string => {
    if (!value) return 'Nieznana data';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Nieznana data';

    return dateFormatter.format(date);
};

const getAnswerLabel = (
    question: MistakeQuestion,
    key: AnswerKey | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};

export const MistakesQuizClient = ({
    initialMistakes,
}: MistakesQuizClientProps) => {
    const [questions, setQuestions] = useState(initialMistakes);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [selectedAnswer, setSelectedAnswer] = useState<AnswerKey | null>(null);
    const [result, setResult] = useState<MistakeAnswerResult | null>(null);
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

        const response = await submitMistakeAnswerAction(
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
            if (result.resolved) {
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

    if (!currentQuestion) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Nie masz aktualnych błędów do powtórzenia.</CardTitle>
                    <CardDescription>
                        Pytania znikają z tej listy, gdy odpowiesz na nie
                        poprawnie w quizie albo w kolejnym egzaminie próbnym.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link href="/teoria/egzamin-probny">
                            Rozpocznij egzamin
                        </Link>
                    </Button>
                    <Button asChild variant="outline">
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
                        <Badge variant="destructive">Twoje błędy</Badge>
                        <Badge variant="default" showIcon={false}>
                            {progressLabel}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {scopeLabels[currentQuestion.scope]}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {currentQuestion.points} pkt
                        </Badge>
                    </div>

                    <div className="space-y-1">
                        <CardTitle className="leading-snug">
                            {currentQuestion.text}
                        </CardTitle>
                        <CardDescription>
                            Ostatni błąd: {formatDate(currentQuestion.lastAnsweredAt)}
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
                                        <p className="font-bold">
                                            {result.isCorrect
                                                ? 'Dobra odpowiedź — pytanie znika z Twoich błędów.'
                                                : 'Jeszcze nie. To pytanie zostaje w Twoich błędach.'}
                                        </p>
                                        <p>
                                            Twoja odpowiedź: {result.selectedAnswer} — {selectedLabel}
                                        </p>
                                        <p>
                                            Poprawna odpowiedź: {result.correctAnswer} — {correctLabel}
                                        </p>
                                    </div>

                                    {explanation && (
                                        <div>
                                            <p className="font-bold">Wyjaśnienie</p>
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
                                {isPending ? 'Sprawdzanie...' : 'Sprawdź odpowiedź'}
                            </Button>
                        ) : (
                            <Button onClick={handleNext}>
                                {result.resolved ? (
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
                            <Link href="/teoria/egzamin-probny">
                                Pełny egzamin próbny
                            </Link>
                        </Button>
                    </div>
                </CardContent>
            </Card>

            <Card>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                            {result?.isCorrect ? (
                                <CheckCircle2 className="size-5" />
                            ) : result ? (
                                <AlertCircle className="size-5" />
                            ) : (
                                <ClipboardList className="size-5" />
                            )}
                        </div>
                        <div>
                            <p className="font-bold">Jak działa ten tryb?</p>
                            <p className="text-muted-foreground text-sm">
                                Widzisz pytania, w których Twoja ostatnia odpowiedź
                                była błędna. Gdy odpowiesz poprawnie, backend zapisuje
                                poprawkę i usuwa pytanie z aktywnych błędów.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
