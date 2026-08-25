import { CalendarX2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';

import type { MyCourse } from '../lib/schemas';

/**
 * Why and when a closed course ended (QA-WEB-091).
 *
 * The status badge only ever says "Zakończony" for an INACTIVE course, the
 * same word whether the student finished the training or the school
 * interrupted it. This shows the actual reason the school recorded, using
 * the same label the school panel already shows on the closed course
 * (StudentCourseClosureCard), plus the closure date and note.
 */
export const CourseClosureNote = ({ course }: { course: MyCourse }) => {
    if (course.status !== 'INACTIVE' || !course.closureReason) return null;

    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
            <Badge variant="secondary">{course.closureReasonLabel}</Badge>
            <IconText
                icon={CalendarX2}
                className="text-muted-foreground gap-1"
                iconClassName="size-3"
                size="xs"
            >
                Zamknięty {formatDate(course.closedAt)}
            </IconText>
            {course.closureNote && (
                <span className="text-muted-foreground w-full">
                    {course.closureNote}
                </span>
            )}
        </div>
    );
};
