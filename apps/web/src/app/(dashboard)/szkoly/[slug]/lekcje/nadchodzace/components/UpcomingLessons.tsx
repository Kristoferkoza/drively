'use client';

import { useTransition } from 'react';

import { CalendarDays, SearchX } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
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
    emptyAction?: { href: string; label: string } | null;
    showFilters?: boolean;
    showTermFilter?: boolean;
    /** Set by the pages that render filters; the others show no filters to narrow by. */
    hasActiveFilters?: boolean;
    schedulingOptions?: LessonSchedulingOptions | null;
    /** The instructors the reader may filter by; absent without lesson management. */
    instructors?: LessonSchedulingOptions['instructors'];
    categories?: LicenseCategory[];
    /** The lesson a link opened this list for; marked when it is on this page. */
    highlightedLessonUuid?: string;
}

export const UpcomingLessons = ({
    groupedLessons,
    totalCount,
    schoolSlug,
    emptyMessage = 'Brak nadchodzących lekcji.',
    emptyAction = null,
    showFilters = true,
    showTermFilter = true,
    hasActiveFilters = false,
    schedulingOptions,
    instructors = [],
    categories = [],
    highlightedLessonUuid,
}: UpcomingLessonsProps) => {
    const [pending, startTransition] = useTransition();
    return (
        <div className="space-y-4">
            {showFilters && (
                <UpcomingLessonsFilters
                    startTransition={startTransition}
                    categories={categories}
                    instructors={instructors}
                    showTermFilter={showTermFilter}
                />
            )}

            {!groupedLessons.length ? (
                <EmptyState
                    icon={hasActiveFilters ? SearchX : CalendarDays}
                    title={
                        hasActiveFilters
                            ? 'Brak pasujących lekcji'
                            : 'Brak jazd'
                    }
                    description={
                        hasActiveFilters
                            ? 'Żadna lekcja nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć cały grafik.'
                            : emptyMessage
                    }
                    action={
                        !hasActiveFilters &&
                        emptyAction && (
                            <EmptyStateAction href={emptyAction.href}>
                                {emptyAction.label}
                            </EmptyStateAction>
                        )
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
                        highlightedLessonUuid={highlightedLessonUuid}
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
