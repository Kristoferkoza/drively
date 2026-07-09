import { SectionHeader } from '@/components/SectionHeader';

import { cn } from '@/lib/cn';
import { formatDate, formatDay } from '@/lib/formatters/date';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type { Lesson } from '../lib/schemas';
import { UpcomingLessonItem } from './UpcomingLessonItem';

interface UpcomingLessonsDaySectionProps {
    date: Date;
    lessons: Lesson[];
    disabled: boolean;
    schoolUuid: string;
    schedulingOptions?: LessonSchedulingOptions | null;
}

export const UpcomingLessonsDaySection = ({
    date,
    lessons,
    disabled,
    schoolUuid,
    schedulingOptions,
}: UpcomingLessonsDaySectionProps) => (
    <section
        className={cn(
            'space-y-2',
            disabled && 'pointer-events-none opacity-50 select-none',
        )}
    >
        <SectionHeader label={`${formatDay(date)} ${formatDate(date)}`} />

        <div className="space-y-2">
            {lessons.map((lesson) => (
                <UpcomingLessonItem
                    key={lesson.uuid}
                    lesson={lesson}
                    schoolUuid={schoolUuid}
                    schedulingOptions={schedulingOptions}
                />
            ))}
        </div>
    </section>
);
