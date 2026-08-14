import { Building2, CalendarClock, Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';

import { HomeProgressCard } from './HomeProgressCard';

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
        <HomeProgressCard
            icon={Car}
            eyebrow="Praktyka"
            title="Jazdy praktyczne"
            actionLabel={actionLabel}
            actionHref={actionHref}
        >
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
                                <span className="text-muted-foreground text-sm tabular-nums">
                                    Przejechane godziny:{' '}
                                    {formatNumber(hoursCompleted)} /{' '}
                                    {formatNumber(totalHours)}
                                </span>
                                <span className="font-heading text-info-text text-lg font-bold tabular-nums">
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
        </HomeProgressCard>
    );
};
