import { Calendar, Clock, User } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate, formatTime } from '@/lib/formatters/date';

import {
    AWAITING_LESSON_ENTRY_DESCRIPTION,
    AWAITING_LESSON_ENTRY_LABEL,
} from '../lib/utils';

interface NextLessonBannerProps {
    topic: string;
    startDatetime: Date;
    endDatetime: Date;
    instructorFullName: string;
    /** The lesson ended and waits for its entry, so it is not ahead any more. */
    awaitingEntry: boolean;
}

/** No gradient slab: blue means interactive here, never important, so the marker and time carry it. */
export const NextLessonBanner = ({
    topic,
    startDatetime,
    endDatetime,
    instructorFullName,
    awaitingEntry,
}: NextLessonBannerProps) => (
    <Card marker>
        <CardContent className="space-y-3 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="font-heading text-label text-muted-foreground uppercase">
                    Następna jazda
                </p>
                {awaitingEntry && (
                    <Badge variant="warning">
                        {AWAITING_LESSON_ENTRY_LABEL}
                    </Badge>
                )}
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
                        {formatTime(startDatetime)} - {formatTime(endDatetime)}
                    </span>
                </IconText>

                <IconText icon={User} iconClassName="size-4">
                    <span>Instruktor: {instructorFullName}</span>
                </IconText>
            </div>
        </CardContent>
    </Card>
);
