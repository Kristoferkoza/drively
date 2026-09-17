import { CalendarX2 } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';

import { formatDate } from '@/lib/formatters/date';

import type { MyCourse } from '../lib/schemas';
import { describeIssuedCertificate } from '../lib/utils';

// The status badge says the same word whether the student finished or the school
// interrupted, so this shows the reason the school actually recorded.
export const CourseClosureNote = ({ course }: { course: MyCourse }) => {
    if (course.status !== 'INACTIVE' || !course.closureReason) return null;

    const certificate = describeIssuedCertificate(course);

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
            {certificate && <span className="w-full">{certificate}</span>}
        </div>
    );
};
