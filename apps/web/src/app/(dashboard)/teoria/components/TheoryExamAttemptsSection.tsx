import Link from 'next/link';

import { CalendarClock, ClipboardList, Trophy } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SectionHeader } from '@/components/SectionHeader';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/formatters/date';
import { formatDuration } from '@/lib/formatters/number';
import { theoryRoutes } from '@/lib/routes';

import type { ExamAttempt } from '../lib/exam-attempts';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';
import type { InProgressExam } from '../lib/theory-summary';
import { ExamStartButton } from './ExamStartButton';

interface TheoryExamAttemptsSectionProps {
    attempts: ExamAttempt[];
    licenseCategoryCode: string;
    canCreateExamSession: boolean;
    inProgressExam?: InProgressExam | null;
    limit?: number;
    showFullHistoryLink?: boolean;
}

const AttemptList = ({ attempts }: { attempts: ExamAttempt[] }) => (
    <div className="space-y-2">
        {attempts.map((attempt) => (
            <div
                key={attempt.sessionId}
                className="flex flex-col gap-3 rounded-lg border p-4 sm:flex-row sm:items-center sm:justify-between"
            >
                <div className="flex items-start gap-3">
                    <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
                        <CalendarClock className="size-5 shrink-0" />
                    </div>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <p className="font-bold">
                                {formatDateTime(attempt.startedAt, {
                                    fallback: 'Nieznana data',
                                })}
                            </p>

                            <Badge
                                variant={
                                    attempt.passed ? 'success' : 'destructive'
                                }
                            >
                                {attempt.passed ? 'Zdany' : 'Niezdany'}
                            </Badge>
                            {attempt.accelerated && (
                                <Badge>Tryb przyspieszony</Badge>
                            )}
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
    canCreateExamSession,
    inProgressExam = null,
    limit = 3,
    showFullHistoryLink = true,
}: TheoryExamAttemptsSectionProps) => {
    const visibleAttempts = attempts.slice(0, limit);
    const historyHref = getTheoryHrefWithLicenseCategory(
        theoryRoutes.examHistory.format(),
        licenseCategoryCode,
    );
    const hasAttempts = visibleAttempts.length > 0;
    const isLink = hasAttempts && showFullHistoryLink;
    // The card only opens the history when there is something to open, so the
    // sentence that promised it must not appear on a card nobody can click.
    // On the history page itself the page header has already said all of this.
    const description = isLink
        ? 'Otwórz kartę, żeby zobaczyć całą historię podejść.'
        : '';

    const card = (
        <Card
            variant={isLink ? 'interactive' : undefined}
            className={cn(isLink && 'cursor-pointer')}
        >
            <CardHeader className="gap-1">
                <CardTitle>
                    <IconText icon={Trophy} iconTone="primary">
                        {showFullHistoryLink
                            ? 'Ostatnie podejścia'
                            : 'Wszystkie podejścia'}
                    </IconText>
                </CardTitle>
                {description && (
                    <CardDescription>{description}</CardDescription>
                )}
            </CardHeader>

            <CardContent>
                {!hasAttempts ? (
                    <div className="flex flex-col items-start gap-4 rounded-lg border border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-3">
                            <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-md">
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

                        <ExamStartButton
                            href={getTheoryHrefWithLicenseCategory(
                                theoryRoutes.exam.format(),
                                licenseCategoryCode,
                            )}
                            canCreateExamSession={canCreateExamSession}
                            inProgressExam={inProgressExam}
                            size="sm"
                        />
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
            {/* On the history page the page title already says this. */}
            {showFullHistoryLink && (
                <SectionHeader label="Historia egzaminów" />
            )}

            {isLink ? (
                <Link
                    href={historyHref}
                    className="focus-visible:focus-ring block rounded-md"
                >
                    {card}
                </Link>
            ) : (
                card
            )}
        </section>
    );
};
