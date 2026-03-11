import type { LessonDayGroup } from '../lib/utils';
import { UpcomingLessonsDaySection } from './UpcomingLessonsDaySection';
import { UpcomingLessonsFilters } from './UpcomingLessonsFilters';

interface UpcomingLessonsProps {
    groupedLessons: LessonDayGroup[];
}

export const UpcomingLessons = ({ groupedLessons }: UpcomingLessonsProps) => {
    return (
        <div className="space-y-4">
            <UpcomingLessonsFilters />

            {!groupedLessons.length ? (
                <div className="text-muted-foreground text-sm">
                    Brak nadchodzących lekcji.
                </div>
            ) : (
                groupedLessons.map((group) => (
                    <UpcomingLessonsDaySection
                        key={group.key}
                        date={group.date}
                        lessons={group.lessons}
                    />
                ))
            )}
        </div>
    );
};
