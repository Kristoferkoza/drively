import {
    ArrowLeft,
    CheckCircle2,
    RotateCcw,
    XCircle,
} from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

interface ExamResultSummaryProps {
    session: MockExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
}

const clampScorePercentage = (score: number, maxScore: number) => {
    if (maxScore <= 0) {
        return 0;
    }

    return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
};

const getScoreDeltaLabel = (score: number, passScore: number) => {
    const difference = score - passScore;

    if (difference > 0) {
        return `+${difference} pkt ponad próg`;
    }

    if (difference === 0) {
        return 'Dokładnie na progu zaliczenia';
    }

    return `${Math.abs(difference)} pkt do zaliczenia`;
};

export const ExamResultSummary = ({
    session,
    onRestart,
    onBack,
}: ExamResultSummaryProps) => {
    const result = session.result;
    const score = result?.score ?? 0;
    const maxScore = result?.maxScore ?? 74;
    const passScore = result?.passScore ?? 68;
    const correctAnswers = result?.correctAnswers ?? 0;
    const totalAnswers = result?.totalAnswers ?? session.totalQuestions;
    const passed = Boolean(result?.passed);
    const scorePercentage = clampScorePercentage(score, maxScore);
    const StatusIcon = passed ? CheckCircle2 : XCircle;
    const iconColor: BgIconColor = passed ? 'green' : 'red';

    return (
        <Card className="rounded-lg shadow-sm">
            <CardContent className="space-y-5 p-4 sm:p-6">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                    <div className="flex min-w-0 items-start gap-4">
                        <BgIcon
                            icon={StatusIcon}
                            color={iconColor}
                            size="xl"
                            className="rounded-xl"
                        />

                        <div className="min-w-0 space-y-2">
                            <Badge
                                variant={
                                    passed ? 'success' : 'destructive'
                                }
                            >
                                {passed
                                    ? 'Egzamin zaliczony'
                                    : 'Egzamin niezaliczony'}
                            </Badge>

                            <div className="space-y-1">
                                <h2
                                    id="mock-exam-result-title"
                                    className="text-2xl leading-tight font-bold sm:text-3xl"
                                >
                                    {score} / {maxScore} pkt
                                </h2>
                                <p className="text-muted-foreground text-sm leading-relaxed sm:text-base">
                                    {getScoreDeltaLabel(score, passScore)} ·{' '}
                                    {correctAnswers} / {totalAnswers} poprawnych
                                    odpowiedzi
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="grid gap-2 sm:flex sm:flex-wrap lg:justify-end">
                        <Button
                            type="button"
                            onClick={onRestart}
                            className="w-full sm:w-auto"
                        >
                            <RotateCcw
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Kolejny egzamin
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            onClick={onBack}
                            className="w-full sm:w-auto"
                        >
                            <ArrowLeft
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Wróć do teorii
                        </Button>
                    </div>
                </div>

                <div className="space-y-2">
                    <div
                        className="bg-muted h-2 overflow-hidden rounded-full"
                        role="progressbar"
                        aria-label="Procent uzyskanych punktów"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={scorePercentage}
                    >
                        <div
                            className={cn(
                                'h-full rounded-full transition-[width] duration-300',
                                passed ? 'bg-green-600' : 'bg-red-500',
                            )}
                            style={{ width: `${scorePercentage}%` }}
                        />
                    </div>

                    <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-xs">
                        <span>{scorePercentage}% maksymalnego wyniku</span>
                        <span>Próg zaliczenia: {passScore} pkt</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
