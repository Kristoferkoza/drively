'use client';

import { useTransition } from 'react';

import { CalendarDays } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import type { LicenseCategory } from '@/lib/category';
import { cn } from '@/lib/cn';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type { LessonDayGroup } from '../lib/utils';
import { LessonScheduleDialog } from './LessonScheduleDialog';
import { UpcomingLessonsDaySection } from './UpcomingLessonsDaySection';
import { UpcomingLessonsFilters } from './UpcomingLessonsFilters';

interface UpcomingLessonsProps {
    groupedLessons: LessonDayGroup[];
    totalCount: number;
    schoolUuid: string;
    emptyMessage?: string;
    showFilters?: boolean;
    schedulingOptions?: LessonSchedulingOptions | null;
    categories?: LicenseCategory[];
}

export const UpcomingLessons = ({
    groupedLessons,
    totalCount,
    schoolUuid,
    emptyMessage = 'Brak nadchodzących lekcji.',
    showFilters = true,
    schedulingOptions,
    categories = [],
}: UpcomingLessonsProps) => {
    const [pending, startTransition] = useTransition();
    const canScheduleLessons = schedulingOptions
        ? schedulingOptions.students.length > 0 &&
          schedulingOptions.instructors.length > 0 &&
          schedulingOptions.vehicles.length > 0
        : false;

    return (
        <div className="space-y-4">
            {showFilters && (
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                        <UpcomingLessonsFilters
                            startTransition={startTransition}
                            categories={categories}
                        />
                    </div>
                    {canScheduleLessons && schedulingOptions && (
                        <LessonScheduleDialog
                            schoolUuid={schoolUuid}
                            options={schedulingOptions}
                        />
                    )}
                </div>
            )}

            {!groupedLessons.length ? (
                <EmptyState
                    icon={CalendarDays}
                    title="Brak lekcji"
                    description={emptyMessage}
                    variant="compact"
                    className={cn(
                        pending && 'pointer-events-none opacity-50 select-none',
                    )}
                />
            ) : (
                groupedLessons.map((group) => (
                    <UpcomingLessonsDaySection
                        key={group.key}
                        date={group.date}
                        lessons={group.lessons}
                        disabled={pending}
                        schoolUuid={schoolUuid}
                        schedulingOptions={
                            canScheduleLessons ? schedulingOptions : null
                        }
                    />
                ))
            )}

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />
        </div>
    );
};
