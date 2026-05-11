import {
    AlertTriangle,
    ArrowLeft,
    CheckCircle2,
    RotateCcw,
    XCircle,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { MockExamSessionPayload } from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

interface ExamResultViewProps {
    session: MockExamSessionPayload;
    onRestart: () => void;
    onBack: () => void;
}

interface ResultStatProps {
    label: string;
    value: string;
    description: string;
}

const clampScorePercentage = (score: number, maxScore: number) => {
    if (maxScore <= 0) return 0;

    return Math.min(100, Math.max(0, Math.round((score / maxScore) * 100)));
};

const ResultStat = ({ label, value, description }: ResultStatProps) => (
    <Card className="bg-muted/30 rounded-lg shadow-none">
        <CardContent className="space-y-1 p-4">
            <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                {label}
            </p>
            <p className="text-xl font-bold tabular-nums">{value}</p>
            <p className="text-muted-foreground text-sm">{description}</p>
        </CardContent>
    </Card>
);

export const ExamResultView = ({
    session,
    onRestart,
    onBack,
}: ExamResultViewProps) => {
    const result = session.result;
    const score = result?.score ?? 0;
    const maxScore = result?.maxScore ?? 74;
    const passScore = result?.passScore ?? 68;
    const correctAnswers = result?.correctAnswers ?? 0;
    const totalAnswers = result?.totalAnswers ?? 32;
    const passed = Boolean(result?.passed);
    const ResultIcon = passed ? CheckCircle2 : XCircle;
    const scorePercentage = clampScorePercentage(score, maxScore);

    return (
        <section className="space-y-4">
            <Card
                className={cn(
                    'overflow-hidden rounded-lg shadow-sm',
                    passed ? 'border-green-200/80' : 'border-red-200/80',
                )}
            >
                <CardContent className="space-y-6 p-4 sm:p-6">
                    <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
                        <div className="flex min-w-0 items-start gap-4">
                            <div
                                className={cn(
                                    'flex size-12 shrink-0 items-center justify-center rounded-xl border',
                                    passed
                                        ? 'border-green-200 bg-green-50 text-green-700'
                                        : 'border-red-200 bg-red-50 text-red-700',
                                )}
                            >
                                <ResultIcon
                                    className="size-6 shrink-0"
                                    aria-hidden="true"
                                />
                            </div>

                            <div className="min-w-0 space-y-2">
                                <p
                                    className={cn(
                                        'text-sm font-bold tracking-wide uppercase',
                                        passed
                                            ? 'text-green-700'
                                            : 'text-red-700',
                                    )}
                                >
                                    Wynik egzaminu próbnego
                                </p>

                                <h2 className="text-2xl leading-tight font-bold sm:text-3xl">
                                    {passed
                                        ? 'Egzamin zaliczony'
                                        : 'Egzamin niezaliczony'}
                                </h2>

                                <p className="text-muted-foreground max-w-2xl text-sm sm:text-base">
                                    {passed
                                        ? 'Świetnie — wynik przekracza wymagany próg. Możesz utrwalać wiedzę albo przejść do kolejnych materiałów.'
                                        : 'Zabrakło kilku punktów do zaliczenia. Przejrzyj wynik, odpocznij chwilę i rozpocznij kolejną próbę.'}
                                </p>
                            </div>
                        </div>

                        <div className="bg-muted/30 rounded-lg border px-4 py-3 lg:min-w-52">
                            <p className="text-muted-foreground text-sm">
                                Próg zaliczenia
                            </p>
                            <p className="text-2xl font-bold tabular-nums">
                                {passScore} pkt
                            </p>
                        </div>
                    </div>

                    <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3 text-sm">
                            <span className="text-muted-foreground">
                                Uzyskany wynik
                            </span>
                            <span className="font-bold tabular-nums">
                                {score} / {maxScore} pkt
                            </span>
                        </div>

                        <div
                            className="bg-muted h-3 overflow-hidden rounded-full"
                            role="progressbar"
                            aria-label="Procent uzyskanych punktów"
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={scorePercentage}
                        >
                            <div
                                className={cn(
                                    'h-full rounded-full transition-[width] duration-300',
                                    passed ? 'bg-green-600' : 'bg-red-600',
                                )}
                                style={{ width: `${scorePercentage}%` }}
                            />
                        </div>
                    </div>

                    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                        <ResultStat
                            label="Punkty"
                            value={`${score} / ${maxScore}`}
                            description={`${scorePercentage}% maksymalnej liczby punktów`}
                        />
                        <ResultStat
                            label="Poprawne odpowiedzi"
                            value={`${correctAnswers} / ${totalAnswers}`}
                            description="Liczba pytań rozwiązanych prawidłowo"
                        />
                        <ResultStat
                            label="Status"
                            value={passed ? 'Zdany' : 'Do poprawy'}
                            description={
                                passed
                                    ? 'Wynik spełnia wymagania egzaminu'
                                    : 'Wynik jest poniżej progu zaliczenia'
                            }
                        />
                    </div>
                </CardContent>
            </Card>

            {session.status === 'expired' && (
                <Card className="border-yellow-300 bg-yellow-50 shadow-sm">
                    <CardContent className="flex items-start gap-3 p-4 text-sm text-gray-900">
                        <AlertTriangle
                            className="mt-0.5 size-4 shrink-0 text-yellow-700"
                            aria-hidden="true"
                        />
                        <p>
                            Czas egzaminu upłynął przed zakończeniem wszystkich
                            pytań.
                        </p>
                    </CardContent>
                </Card>
            )}

            <div className="grid gap-3 sm:flex sm:flex-wrap">
                <Button onClick={onRestart} className="w-full sm:w-auto">
                    <RotateCcw className="size-4 shrink-0" aria-hidden="true" />
                    Rozpocznij kolejny egzamin
                </Button>

                <Button
                    variant="outline"
                    onClick={onBack}
                    className="w-full sm:w-auto"
                >
                    <ArrowLeft className="size-4 shrink-0" aria-hidden="true" />
                    Wróć do teorii
                </Button>
            </div>
        </section>
    );
};
