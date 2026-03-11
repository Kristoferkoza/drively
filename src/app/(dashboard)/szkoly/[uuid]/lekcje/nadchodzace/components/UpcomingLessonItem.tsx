import { Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { TimeRange } from '@/components/time/TimeRange';
import { Badge } from '@/components/ui/badge';

import { LessonStatusBadge } from '../../../(upcoming-lessons)/components/LessonStatusBadge';
import type { Lesson } from '../lib/schemas';

interface UpcomingLessonItemProps {
    lesson: Lesson;
}

export const UpcomingLessonItem = ({ lesson }: UpcomingLessonItemProps) => (
    <div className="bg-muted rounded-md px-4 py-2 transition-colors">
        <div className="flex items-center gap-3">
            <TimeRange startTime={lesson.startTime} endTime={lesson.endTime} />

            <div className="bg-border h-8 w-px" />

            <div className="min-w-0 flex-1 space-y-1">
                <p className="truncate text-sm font-bold">
                    {lesson.studentName}
                </p>

                <IconText
                    icon={Car}
                    iconClassName="size-3"
                    className="truncate text-xs"
                >
                    {lesson.vehicleName}
                </IconText>
            </div>

            <div className="flex items-center gap-2">
                <LessonStatusBadge status={lesson.status} />
                <Badge variant="primary">Kat. {lesson.category}</Badge>
            </div>
        </div>
    </div>
);
