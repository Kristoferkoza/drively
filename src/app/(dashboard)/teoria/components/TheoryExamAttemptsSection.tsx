import Link from 'next/link';

import { CalendarClock, ClipboardList, Trophy } from 'lucide-react';

import { SectionHeader } from '@/components/SectionHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { ExamAttempt } from '../lib/exam-attempts';

interface TheoryExamAttemptsSectionProps {
    attempts: ExamAttempt[];
}

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

const formatDate = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Nieznana data';

    return dateFormatter.format(date);
};

const formatDuration = (seconds: number | null): string => {
    if (seconds == null) return 'Brak czasu';

    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;

    if (minutes <= 0) return `${remainingSeconds} s`;
    if (remainingSeconds === 0) return `${minutes} min`;

    return `${minutes} min ${remainingSeconds} s`;
};

export const TheoryExamAttemptsSection = ({
    attempts,
}: TheoryExamAttemptsSectionProps) => {
    const latestAttempts = attempts.slice(0, 5);

    return (
        <section className="space-y-3">
            <SectionHeader label="Historia egzaminów" />

            <Card>
                <CardHeader className="gap-1">
                    <CardTitle className="flex items-center gap-2">
                        <Trophy className="text-primary size-5 shrink-0" />
                        Ostatnie podejścia
                    </CardTitle>
                    <CardDescription>
                        Wyniki pełnych egzaminów próbnych rozwiązanych na Twoim
                        koncie.
                    </CardDescription>
                </CardHeader>

                <CardContent>
                    {latestAttempts.length === 0 ? (
                        <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
                            <div className="flex items-start gap-3">
                                <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                                    <ClipboardList className="size-5 shrink-0" />
                                </div>

                                <div className="space-y-1">
                                    <p className="font-bold">
                                        Nie masz jeszcze zakończonych egzaminów.
                                    </p>
                                    <p className="text-muted-foreground text-sm">
                                        Rozwiąż pierwszy egzamin próbny, a jego
                                        wynik pojawi się w historii.
                                    </p>
                                </div>
                            </div>

                            <Button asChild size="sm">
                                <Link href="/teoria/egzamin-probny">
                                    Rozpocznij egzamin
                                </Link>
                            </Button>
                        </div>
                    ) : (
                        <div className="space-y-2">
                            {latestAttempts.map((attempt) => (
                                <div
                                    key={attempt.sessionId}
                                    className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
                                >
                                    <div className="flex items-start gap-3">
                                        <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                                            <CalendarClock className="size-5 shrink-0" />
                                        </div>

                                        <div className="space-y-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="font-bold">
                                                    {formatDate(
                                                        attempt.startedAt,
                                                    )}
                                                </p>

                                                <Badge
                                                    variant={
                                                        attempt.passed
                                                            ? 'success'
                                                            : 'destructive'
                                                    }
                                                >
                                                    {attempt.passed
                                                        ? 'Zdany'
                                                        : 'Niezdany'}
                                                </Badge>
                                            </div>

                                            <p className="text-muted-foreground text-sm">
                                                Czas:{' '}
                                                {formatDuration(
                                                    attempt.durationSeconds,
                                                )}{' '}
                                                · poprawne odpowiedzi:{' '}
                                                {attempt.correctAnswers}/
                                                {attempt.totalAnswers}
                                            </p>
                                        </div>
                                    </div>

                                    <div className="sm:text-right">
                                        <p className="text-2xl font-bold tabular-nums">
                                            {attempt.score}/{attempt.maxScore}
                                        </p>
                                        <p className="text-muted-foreground text-xs">
                                            próg: {attempt.passScore} pkt
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </section>
    );
};
