import Link from 'next/link';

import { ArrowRight, Building2, CalendarClock, Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { SignTile } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';

interface DrivingProgressCardProps {
    courseTitle: string | null;
    schoolName: string | null;
    hoursCompleted: number;
    totalHours: number;
    nextLessonLabel: string | null;
    actionHref: string;
    actionLabel: string;
}

export const DrivingProgressCard = ({
    courseTitle,
    schoolName,
    hoursCompleted,
    totalHours,
    nextLessonLabel,
    actionHref,
    actionLabel,
}: DrivingProgressCardProps) => {
    const hasCourse = Boolean(courseTitle);
    const hasHours = totalHours > 0;
    const percent = calculatePercent(hoursCompleted, totalHours);

    return (
        <article className="shadow-card hover:shadow-card-hover bg-card border-border flex flex-col rounded-2xl border p-6 transition-shadow duration-300">
            <div className="flex items-start gap-4">
                <SignTile icon={Car} variant="soft" size="sm" />
                <div className="min-w-0 flex-1">
                    <p className="text-muted-foreground text-xs font-bold tracking-wide uppercase">
                        Praktyka
                    </p>
                    <h2 className="font-archivo text-xl font-bold">
                        Jazdy praktyczne
                    </h2>
                </div>
            </div>

            {hasCourse ? (
                <div className="mt-5 space-y-4">
                    <p className="text-foreground text-sm font-bold wrap-break-word">
                        {courseTitle}
                    </p>

                    {schoolName && (
                        <IconText
                            icon={Building2}
                            size="sm"
                            textClassName="text-muted-foreground wrap-break-word"
                            childrenAsText
                        >
                            {schoolName}
                        </IconText>
                    )}

                    {hasHours && (
                        <div className="space-y-2">
                            <div className="flex items-baseline justify-between gap-2">
                                <span className="text-muted-foreground text-sm">
                                    Przejechane godziny:{' '}
                                    {formatNumber(hoursCompleted)} /{' '}
                                    {formatNumber(totalHours)}
                                </span>
                                <span className="font-archivo text-info-text text-lg font-bold tabular-nums">
                                    {formatPercent(percent)}
                                </span>
                            </div>
                            <Progress
                                value={percent}
                                aria-label={`Postęp jazd praktycznych: ${formatPercent(percent)}`}
                            />
                        </div>
                    )}

                    {nextLessonLabel ? (
                        <Badge
                            variant="pending"
                            showIcon={false}
                            className="max-w-full text-left leading-snug whitespace-normal"
                        >
                            <CalendarClock
                                className="size-3 shrink-0"
                                aria-hidden="true"
                            />
                            {nextLessonLabel}
                        </Badge>
                    ) : (
                        <p className="text-muted-foreground text-sm">
                            Brak zaplanowanej najbliższej jazdy.
                        </p>
                    )}
                </div>
            ) : (
                <p className="text-muted-foreground mt-5 text-sm">
                    Wybierz kategorię prawa jazdy i porównaj szkoły, żeby
                    rozpocząć pierwszy kurs.
                </p>
            )}

            <Button className="group mt-6 self-start" asChild>
                <Link href={actionHref}>
                    {actionLabel}
                    <ArrowRight
                        className="size-4 shrink-0 transition-transform group-hover:translate-x-1"
                        aria-hidden="true"
                    />
                </Link>
            </Button>
        </article>
    );
};
