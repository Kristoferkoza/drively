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

import { cn } from '@/lib/cn';

import type { ExamAttempt } from '../lib/exam-attempts';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';

interface TheoryExamAttemptsSectionProps {
    attempts: ExamAttempt[];
    licenseCategoryCode: string;
    limit?: number;
    showFullHistoryLink?: boolean;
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

const AttemptList = ({ attempts }: { attempts: ExamAttempt[] }) => (
    <div className="space-y-2">
        {attempts.map((attempt) => (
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
                                {formatDate(attempt.startedAt)}
                            </p>

                            <Badge
                                variant={
                                    attempt.passed ? 'success' : 'destructive'
                                }
                            >
                                {attempt.passed ? 'Zdany' : 'Niezdany'}
                            </Badge>
                        </div>

                        <p className="text-muted-foreground text-sm">
                            Czas: {formatDuration(attempt.durationSeconds)} ·
                            poprawne odpowiedzi: {attempt.correctAnswers}/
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
);

export const TheoryExamAttemptsSection = ({
    attempts,
    licenseCategoryCode,
    limit = 3,
    showFullHistoryLink = true,
}: TheoryExamAttemptsSectionProps) => {
    const visibleAttempts = attempts.slice(0, limit);
    const historyHref = getTheoryHrefWithLicenseCategory(
        '/teoria/historia-egzaminow',
        licenseCategoryCode,
    );
    const hasAttempts = visibleAttempts.length > 0;
    const description = showFullHistoryLink
        ? 'Na dashboardzie pokazujemy 3 ostatnie egzaminy próbne. Kliknij kartę, aby przejść do pełnej historii podejść.'
        : 'Pełna lista zakończonych egzaminów próbnych dla wybranej kategorii prawa jazdy.';

    const card = (
        <Card
            variant={
                hasAttempts && showFullHistoryLink ? 'interactive' : undefined
            }
            className={cn(
                hasAttempts && showFullHistoryLink && 'cursor-pointer',
            )}
        >
            <CardHeader className="gap-1">
                <CardTitle className="flex items-center gap-2">
                    <Trophy className="text-primary size-5 shrink-0" />
                    Ostatnie podejścia
                </CardTitle>
                <CardDescription>{description}</CardDescription>
            </CardHeader>

            <CardContent>
                {!hasAttempts ? (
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
                            <Link
                                href={getTheoryHrefWithLicenseCategory(
                                    '/teoria/egzamin-probny',
                                    licenseCategoryCode,
                                )}
                            >
                                Rozpocznij egzamin
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <AttemptList attempts={visibleAttempts} />
                    </div>
                )}
            </CardContent>
        </Card>
    );

    return (
        <section className="space-y-3">
            <SectionHeader label="Historia egzaminów" />

            {hasAttempts && showFullHistoryLink ? (
                <Link
                    href={historyHref}
                    className="focus-ring block rounded-xl"
                >
                    {card}
                </Link>
            ) : (
                card
            )}
        </section>
    );
};
