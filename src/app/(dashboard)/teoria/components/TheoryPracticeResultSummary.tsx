import type { ReactNode } from 'react';
import Link from 'next/link';

import { CheckCircle2, RotateCcw, Trophy, XCircle } from 'lucide-react';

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

import { getTheoryQuestionAnswerLabel } from '../lib/question-format';

interface TheoryPracticeResultQuestion<TAnswer extends string> {
    sourceQuestionId: string;
    text: string;
    options: Array<{
        key: TAnswer;
        label: string;
    }>;
}

interface TheoryPracticeResult<TAnswer extends string> {
    isCorrect: boolean;
    selectedAnswer: TAnswer;
    correctAnswer: TAnswer;
}

export interface TheoryPracticeResultSummaryItem<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    question: TQuestion;
    result: TResult;
}

interface TheoryPracticeResultSummaryProps<
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
> {
    title: string;
    description: ReactNode;
    modeLabel: string;
    items: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>[];
    backHref: string;
    backLabel?: string;
    restartLabel?: string;
    onRestart: () => void;
}

const getSummary = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>(
    items: TheoryPracticeResultSummaryItem<TQuestion, TAnswer, TResult>[],
) => {
    const correctAnswers = items.filter((item) => item.result.isCorrect).length;
    const totalAnswers = items.length;
    const score = calculatePercent(correctAnswers, totalAnswers);

    return { correctAnswers, totalAnswers, score };
};

export const TheoryPracticeResultSummary = <
    TQuestion extends TheoryPracticeResultQuestion<TAnswer>,
    TAnswer extends string,
    TResult extends TheoryPracticeResult<TAnswer>,
>({
    title,
    description,
    modeLabel,
    items,
    backHref,
    backLabel = 'Wróć do teorii',
    restartLabel = 'Uruchom ponownie',
    onRestart,
}: TheoryPracticeResultSummaryProps<TQuestion, TAnswer, TResult>) => {
    const { correctAnswers, totalAnswers, score } = getSummary(items);

    return (
        <Card className="rounded-lg shadow-sm">
            <CardHeader className="gap-3">
                <div className="flex items-start gap-3">
                    <BgIcon
                        icon={Trophy}
                        color={score >= 80 ? 'green' : 'yellow'}
                    />
                    <div className="space-y-1">
                        <CardTitle>{title}</CardTitle>
                        <CardDescription>{description}</CardDescription>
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
                        <p className="text-lg font-bold">{modeLabel}</p>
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
                        {restartLabel}
                        <RotateCcw className="size-4 shrink-0" />
                    </Button>
                    <Button asChild>
                        <Link href={backHref}>{backLabel}</Link>
                    </Button>
                </div>
            </CardContent>
        </Card>
    );
};
