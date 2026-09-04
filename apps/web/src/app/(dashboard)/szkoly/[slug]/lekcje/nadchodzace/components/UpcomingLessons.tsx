'use client';

import { useTransition } from 'react';

import { CalendarDays, SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import type { LicenseCategory } from '@/lib/category';
import { cn } from '@/lib/cn';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

import type { LessonDayGroup } from '../lib/utils';
import { UpcomingLessonsDaySection } from './UpcomingLessonsDaySection';
import { UpcomingLessonsFilters } from './UpcomingLessonsFilters';

interface UpcomingLessonsProps {
    groupedLessons: LessonDayGroup[];
    totalCount: number;
    schoolSlug: string;
    /** Shown when the list is empty and no filter narrowed it. */
    emptyMessage?: string;
    showFilters?: boolean;
    /**
     * True when at least one filter is narrowing the list. Only the upcoming
     * page can set it: the other two consumers render with `showFilters`
     * false, so nothing there can narrow anything.
     */
    hasActiveFilters?: boolean;
    schedulingOptions?: LessonSchedulingOptions | null;
    categories?: LicenseCategory[];
}

export const UpcomingLessons = ({
    groupedLessons,
    totalCount,
    schoolSlug,
    emptyMessage = 'Brak nadchodzących lekcji.',
    showFilters = true,
    hasActiveFilters = false,
    schedulingOptions,
    categories = [],
}: UpcomingLessonsProps) => {
    const [pending, startTransition] = useTransition();
    return (
        <div className="space-y-4">
            {showFilters && (
                <UpcomingLessonsFilters
                    startTransition={startTransition}
                    categories={categories}
                />
            )}

            {!groupedLessons.length ? (
                <EmptyState
                    icon={hasActiveFilters ? SearchX : CalendarDays}
                    title={
                        hasActiveFilters
                            ? 'Brak pasujących lekcji'
                            : 'Brak lekcji'
                    }
                    description={
                        hasActiveFilters
                            ? 'Żadna lekcja nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć cały grafik.'
                            : emptyMessage
                    }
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
                        schoolSlug={schoolSlug}
                        schedulingOptions={schedulingOptions}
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
