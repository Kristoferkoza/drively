import { SectionHeader } from '@/components/SectionHeader';

import { cn } from '@/lib/cn';
import { formatDate, formatDay } from '@/lib/formatters/date';
import type {
    DrivingLesson as Lesson,
    LessonSchedulingOptions,
} from '@/lib/lesson/schemas';

import { UpcomingLessonItem } from './UpcomingLessonItem';

interface UpcomingLessonsDaySectionProps {
    date: Date;
    lessons: Lesson[];
    disabled: boolean;
    schoolSlug: string;
    schedulingOptions?: LessonSchedulingOptions | null;
    highlightedLessonUuid?: string;
}

export const UpcomingLessonsDaySection = ({
    date,
    lessons,
    disabled,
    schoolSlug,
    schedulingOptions,
    highlightedLessonUuid,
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
                    schoolSlug={schoolSlug}
                    schedulingOptions={schedulingOptions}
                    highlighted={lesson.uuid === highlightedLessonUuid}
                />
            ))}
        </div>
    </section>
);
