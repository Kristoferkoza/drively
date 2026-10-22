import {
    ArrowLeft,
    ArrowRight,
    CheckCircle2,
    RotateCcw,
    XCircle,
} from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';

import type { ExamSessionPayload } from '@/app/(dashboard)/teoria/lib/schemas';
import { cn } from '@/lib/cn';
import { calculatePercent, formatPercent } from '@/lib/formatters/number';
import { theoryExamFacts } from '@/lib/theory-exam-facts';

interface ExamResultSummaryProps {
    session: ExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
    restartLabel?: string;
    backLabel?: string;
    restartIcon?: 'restart' | 'continue';
}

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
    restartLabel = 'Kolejny egzamin',
    backLabel = 'Wróć do teorii',
    restartIcon = 'restart',
}: ExamResultSummaryProps) => {
    const result = session.result;
    const score = result?.score ?? 0;
    const maxScore = result?.maxScore ?? theoryExamFacts.maxScore;
    const passScore = result?.passScore ?? theoryExamFacts.passScore;
    const correctAnswers = result?.correctAnswers ?? 0;
    const totalAnswers = result?.totalAnswers ?? session.totalQuestions;
    const passed = Boolean(result?.passed);
    const scorePercentage = calculatePercent(score, maxScore);
    const StatusIcon = passed ? CheckCircle2 : XCircle;
    const RestartIcon = restartIcon === 'continue' ? ArrowRight : RotateCcw;
    const iconColor: BgIconColor = passed ? 'green' : 'red';

    return (
        <Card>
            <CardContent className="space-y-5 p-4 sm:p-6">
                <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-center">
                    <div className="flex min-w-0 items-start gap-4">
                        <BgIcon
                            icon={StatusIcon}
                            color={iconColor}
                            size="xl"
                            className="rounded-md"
                        />

                        <div className="min-w-0 space-y-2">
                            <div className="flex flex-wrap gap-2">
                                <Badge
                                    variant={passed ? 'success' : 'destructive'}
                                >
                                    {passed
                                        ? 'Egzamin zaliczony'
                                        : 'Egzamin niezaliczony'}
                                </Badge>
                                {session.accelerated && (
                                    <Badge>Tryb przyspieszony</Badge>
                                )}
                            </div>

                            <div className="space-y-2">
                                <Heading
                                    level={2}
                                    size="lg"
                                    className="leading-tight"
                                    id="exam-session-result-title"
                                >
                                    {score} / {maxScore} pkt
                                </Heading>
                                <p className="text-muted-foreground text-sm sm:text-base">
                                    {getScoreDeltaLabel(score, passScore)} ·{' '}
                                    {correctAnswers} / {totalAnswers} poprawnych
                                    odpowiedzi
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="flex flex-col gap-2 sm:flex-wrap lg:flex-row lg:justify-end">
                        <Button
                            type="button"
                            onClick={onRestart}
                            className="w-full sm:w-auto"
                        >
                            <RestartIcon
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {restartLabel}
                        </Button>

                        <Button
                            type="button"
                            variant="outline"
                            icon={ArrowLeft}
                            onClick={onBack}
                            className="w-full sm:w-auto"
                        >
                            {backLabel}
                        </Button>
                    </div>
                </div>

                <div className="space-y-2">
                    <Progress
                        value={scorePercentage}
                        aria-label="Procent uzyskanych punktów"
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={scorePercentage}
                        className={cn(
                            'bg-muted h-2',
                            passed
                                ? '[&>div]:bg-green-600'
                                : '[&>div]:bg-red-600',
                        )}
                    />

                    <div className="text-muted-foreground flex flex-wrap justify-between gap-2 text-sm">
                        <span>
                            {formatPercent(scorePercentage)} maksymalnego wyniku
                        </span>
                        <span>Próg zaliczenia: {passScore} pkt</span>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
