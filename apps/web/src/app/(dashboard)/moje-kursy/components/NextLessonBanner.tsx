import { Calendar, Clock, User } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate, formatTime } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';

import {
    AWAITING_LESSON_ENTRY_DESCRIPTION,
    getNextLessonBadge,
} from '../lib/utils';

interface NextLessonBannerProps {
    topic: string;
    startDatetime: Date;
    endDatetime: Date;
    instructorFullName: string;
    /** A proposal the learner has not confirmed reads differently from a booked lesson. */
    status: DrivingLesson['status'];
    /** The lesson ended and waits for its entry, so it is not ahead any more. */
    awaitingEntry: boolean;
}

/** No gradient slab: blue means interactive here, never important, so the marker and time carry it. */
export const NextLessonBanner = ({
    topic,
    startDatetime,
    endDatetime,
    instructorFullName,
    status,
    awaitingEntry,
}: NextLessonBannerProps) => {
    const badge = getNextLessonBadge(status, awaitingEntry);

    return (
        <Card marker>
            <CardContent className="space-y-3 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-heading text-label text-muted-foreground uppercase">
                        Następna jazda
                    </p>
                    <Badge variant={badge.variant}>{badge.label}</Badge>
                </div>

                <Heading level={2}>{topic}</Heading>

                {awaitingEntry && (
                    <p className="text-muted-foreground text-sm">
                        {AWAITING_LESSON_ENTRY_DESCRIPTION}
                    </p>
                )}

                <div className="text-muted-foreground flex flex-col gap-2 text-sm sm:flex-row sm:gap-4">
                    <IconText icon={Calendar} iconClassName="size-4">
                        <span className="tabular-nums">
                            {formatDate(startDatetime)}
                        </span>
                    </IconText>

                    <IconText icon={Clock} iconClassName="size-4">
                        <span className="tabular-nums">
                            {formatTime(startDatetime)} -{' '}
                            {formatTime(endDatetime)}
                        </span>
                    </IconText>

                    <IconText icon={User} iconClassName="size-4">
                        <span>Instruktor: {instructorFullName}</span>
                    </IconText>
                </div>
            </CardContent>
        </Card>
    );
};
