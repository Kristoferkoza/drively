import Link from 'next/link';

import { CalendarClock, ClipboardList, Trophy } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { IconText } from '@/components/IconText';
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
import { formatDateTime } from '@/lib/formatters/date';
import { formatDuration } from '@/lib/formatters/number';
import { theoryRoutes } from '@/lib/routes';

import type { ExamAttempt } from '../lib/exam-attempts';
import { getTheoryHrefWithLicenseCategory } from '../lib/license-category-url';

interface TheoryExamAttemptsSectionProps {
    attempts: ExamAttempt[];
    licenseCategoryCode: string;
    limit?: number;
    showFullHistoryLink?: boolean;
}

type AttemptsT = Awaited<ReturnType<typeof getTranslations<'theory.attempts'>>>;

const AttemptList = ({
    attempts,
    t,
}: {
    attempts: ExamAttempt[];
    t: AttemptsT;
}) => (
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
                                {formatDateTime(attempt.startedAt, {
                                    fallback: t('unknownDate'),
                                })}
                            </p>

                            <Badge
                                variant={
                                    attempt.passed ? 'success' : 'destructive'
                                }
                            >
                                {attempt.passed ? t('passed') : t('failed')}
                            </Badge>
                        </div>

                        <p className="text-muted-foreground text-sm">
                            {t('resultLine', {
                                duration: formatDuration(
                                    attempt.durationSeconds,
                                ),
                                correct: attempt.correctAnswers,
                                total: attempt.totalAnswers,
                            })}
                        </p>
                    </div>
                </div>

                <div className="sm:text-right">
                    <p className="text-2xl font-bold tabular-nums">
                        {attempt.score}/{attempt.maxScore}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        {t('thresholdLine', { points: attempt.passScore })}
                    </p>
                </div>
            </div>
        ))}
    </div>
);

export const TheoryExamAttemptsSection = async ({
    attempts,
    licenseCategoryCode,
    limit = 3,
    showFullHistoryLink = true,
}: TheoryExamAttemptsSectionProps) => {
    const t = await getTranslations('theory.attempts');
    const visibleAttempts = attempts.slice(0, limit);
    const historyHref = getTheoryHrefWithLicenseCategory(
        theoryRoutes.examHistory.format(),
        licenseCategoryCode,
    );
    const hasAttempts = visibleAttempts.length > 0;
    const description = showFullHistoryLink
        ? t('dashboardDescription')
        : t('fullHistoryDescription');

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
                <CardTitle>
                    <IconText icon={Trophy} iconTone="primary">
                        {t('title')}
                    </IconText>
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
                                <p className="font-bold">{t('emptyTitle')}</p>
                                <p className="text-muted-foreground text-sm">
                                    {t('emptyDescription')}
                                </p>
                            </div>
                        </div>

                        <Button asChild size="sm">
                            <Link
                                href={getTheoryHrefWithLicenseCategory(
                                    theoryRoutes.exam.format(),
                                    licenseCategoryCode,
                                )}
                            >
                                {t('startExam')}
                            </Link>
                        </Button>
                    </div>
                ) : (
                    <div className="space-y-4">
                        <AttemptList attempts={visibleAttempts} t={t} />
                    </div>
                )}
            </CardContent>
        </Card>
    );

    return (
        <section className="space-y-3">
            <SectionHeader label={t('historyLink')} />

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
