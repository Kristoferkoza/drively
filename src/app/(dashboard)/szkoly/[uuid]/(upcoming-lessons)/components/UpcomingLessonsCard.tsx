import { CalendarDays } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';

import { schoolRoutes } from '@/lib/routes';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import type { WorkLesson } from '../lib/schemas';
import { UpcomingLessonItem } from './UpcomingLessonItem';

export function UpcomingLessonsCard({
    schoolUuid,
    lessons,
}: {
    schoolUuid: string;
    lessons: WorkLesson[];
}) {
    const upcoming = lessons.slice(0, 3);
    const moreCount = Math.max(0, lessons.length - upcoming.length);

    return (
        <DashboardCardWrapper
            title="Twoje lekcje"
            href={schoolRoutes.lessons.format({ schoolUuid })}
            icon={CalendarDays}
            contentClassName="px-4 pt-2"
        >
            {upcoming.length === 0 ? (
                <EmptyState
                    icon={CalendarDays}
                    title="Brak zaplanowanych zajęć"
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {upcoming.map((lesson) => (
                        <UpcomingLessonItem key={lesson.uuid} lesson={lesson} />
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
}
