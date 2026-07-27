import { Calendar, Clock, User } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Card, CardContent } from '@/components/ui/card';

import { formatDate, formatTime } from '@/lib/formatters/date';

interface NextLessonBannerProps {
    topic: string;
    startDatetime: Date;
    endDatetime: Date;
    instructorFullName: string;
}

/**
 * The lesson the student is waiting for, and the subject of this screen.
 *
 * The gradient slab it used to sit on was the only place in the product where
 * blue meant "important" rather than "interactive", so the emphasis moves to
 * the section marker and the time, which is what the student actually reads.
 */
export const NextLessonBanner = ({
    topic,
    startDatetime,
    endDatetime,
    instructorFullName,
}: NextLessonBannerProps) => (
    <Card marker>
        <CardContent className="space-y-3 p-5">
            <p className="font-heading text-label text-muted-foreground uppercase">
                Następna jazda
            </p>

            <h2 className="font-heading text-lg font-bold tracking-tight">
                {topic}
            </h2>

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
