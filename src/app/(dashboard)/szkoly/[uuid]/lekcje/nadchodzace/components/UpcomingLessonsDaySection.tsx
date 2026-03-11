import { SectionHeader } from '@/components/SectionHeader';

import { formatDate, formatDay } from '@/utils/date';

import type { Lesson } from '../lib/schemas';
import { UpcomingLessonItem } from './UpcomingLessonItem';

interface UpcomingLessonsDaySectionProps {
    date: Date;
    lessons: Lesson[];
}

export const UpcomingLessonsDaySection = ({
    date,
    lessons,
}: UpcomingLessonsDaySectionProps) => (
    <section className="space-y-2">
        <SectionHeader label={`${formatDay(date)} ${formatDate(date)}`} />

        <div className="space-y-2">
            {lessons.map((lesson) => (
                <UpcomingLessonItem key={lesson.uuid} lesson={lesson} />
            ))}
        </div>
    </section>
);
