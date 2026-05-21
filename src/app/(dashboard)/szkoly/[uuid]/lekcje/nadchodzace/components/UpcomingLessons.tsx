'use client';

import { useTransition } from 'react';

import { cn } from '@/lib/cn';

import type { LessonDayGroup } from '../lib/utils';
import { UpcomingLessonsDaySection } from './UpcomingLessonsDaySection';
import { UpcomingLessonsFilters } from './UpcomingLessonsFilters';

interface UpcomingLessonsProps {
    groupedLessons: LessonDayGroup[];
    schoolUuid: string;
    emptyMessage?: string;
    showFilters?: boolean;
}

export const UpcomingLessons = ({
    groupedLessons,
    schoolUuid,
    emptyMessage = 'Brak nadchodzących lekcji.',
    showFilters = true,
}: UpcomingLessonsProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4">
            {showFilters && (
                <UpcomingLessonsFilters startTransition={startTransition} />
            )}

            {!groupedLessons.length ? (
                <div
                    className={cn(
                        'text-muted-foreground text-sm',
                        pending && 'pointer-events-none opacity-50 select-none',
                    )}
                >
                    {emptyMessage}
                </div>
            ) : (
                groupedLessons.map((group) => (
                    <UpcomingLessonsDaySection
                        key={group.key}
                        date={group.date}
                        lessons={group.lessons}
                        disabled={pending}
                        schoolUuid={schoolUuid}
                    />
                ))
            )}
        </div>
    );
};
