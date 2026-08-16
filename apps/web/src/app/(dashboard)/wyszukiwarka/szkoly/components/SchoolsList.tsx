'use client';

import { useState, useTransition } from 'react';
import { useSearchParams } from 'next/navigation';

import { parseAsString, parseAsStringLiteral, useQueryState } from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';

import type { PublicCity } from '@/app/(public)/szkoly-jazdy/lib/schemas';
import { CATEGORY_VALUES, type LicenseCategory } from '@/lib/category';
import {
    useFunnelImpressions,
    useFunnelStep,
} from '@/lib/funnel/useFunnelStep';
import { searchRoutes } from '@/lib/routes';

import type { DrivingSchool } from '../lib/schemas';
import { useSchoolComparison } from '../lib/useSchoolComparison';
import { SchoolCard } from './SchoolCard';
import { SchoolComparisonBar } from './SchoolComparisonBar';
import { SchoolComparisonSheet } from './SchoolComparisonSheet';
import { SchoolListFilters } from './SchoolsListFilters';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    categories: LicenseCategory[];
    cities: PublicCity[];
    /** The radius matched nothing and the backend ignored it (L26-DISC-01). */
    locationWidened: boolean;
}

export const SchoolsList = ({
    schools,
    totalCount,
    categories,
    cities,
    locationWidened,
}: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName, setCategoryName] = useQueryState(
        'kategoria',
        parseAsStringLiteral(CATEGORY_VALUES).withOptions({
            shallow: false,
            startTransition,
        }),
    );

    const [courseMode] = useQueryState(
        'trybKursu',
        parseAsString.withOptions({
            shallow: false,
            startTransition,
        }),
    );

    const [radiusKm] = useQueryState(
        'promienKm',
        parseAsString.withOptions({ shallow: false, startTransition }),
    );

    // One step per distinct result set: the category, the count and whether it
    // was empty. Scrolling or re-rendering the same list is not a new step.
    useFunnelStep(
        schools.length === 0 ? 'SEARCH_NO_RESULTS' : 'SEARCH_RESULTS',
        categoryName ? `${categoryName}:${totalCount}` : null,
        { category: categoryName ?? undefined },
    );

    // One row per school on the page, in one request (L26-AN-04). Without it a
    // school can be told how many people opened it but never how many saw it,
    // which is the step where most of them are actually lost.
    useFunnelImpressions(
        'SCHOOL_LISTED',
        categoryName
            ? `${categoryName}:${schools.map((s) => s.uuid).join(',')}`
            : null,
        schools.map((school) => school.uuid),
        categoryName ?? undefined,
    );

    const [isComparisonOpen, setIsComparisonOpen] = useState(false);
    const comparison = useSchoolComparison(categoryName);

    // Read from the address rather than from every filter hook: the empty state
    // only needs to know that the learner narrowed the search somehow.
    const searchParams = useSearchParams();
    const hasFiltersBeyondCategory = [...searchParams.keys()].some(
        (key) => key !== 'kategoria' && key !== 'strona',
    );

    return (
        <>
            <SchoolListFilters
                categories={categories}
                cities={cities}
                startTransition={startTransition}
            />

            {!categoryName ? (
                <EmptyState
                    title="Wybierz kategorię kursu"
                    description="Najpierw wskaż kategorię prawa jazdy, żeby porównać właściwe ceny, warianty kursów i wymagania formalne."
                    action={
                        <EmptyStateAction
                            href={searchRoutes.categoryPicker.format()}
                        >
                            Wybierz kategorię
                        </EmptyStateAction>
                    }
                />
            ) : schools.length === 0 ? (
                // Blaming the category for an empty page sent the learner to
                // change it, when what actually matched nothing was a name, a
                // city or a price they had typed themselves.
                <EmptyState
                    title="Nie znaleźliśmy pasujących szkół"
                    description={
                        hasFiltersBeyondCategory
                            ? `Żadna szkoła w kategorii ${categoryName} nie pasuje do pozostałych filtrów.`
                            : `Brak aktywnych, zweryfikowanych ofert dla kategorii ${categoryName}.`
                    }
                    action={
                        hasFiltersBeyondCategory ? (
                            <EmptyStateAction
                                href={`${searchRoutes.schools.format()}?kategoria=${categoryName}`}
                            >
                                Wyczyść pozostałe filtry
                            </EmptyStateAction>
                        ) : (
                            <EmptyStateAction
                                onClick={() => setCategoryName(null)}
                            >
                                Zmień kategorię
                            </EmptyStateAction>
                        )
                    }
                />
            ) : (
                <div className="space-y-4">
                    {/* The backend widened the radius rather than claim the
                        area has no schools. Saying so is the other half of that
                        decision: results quietly outside the radius the learner
                        set would be a different kind of wrong. */}
                    {locationWidened && (
                        <p
                            role="status"
                            className="border-warning bg-card text-foreground rounded-md border border-l-4 p-3 text-sm"
                        >
                            {radiusKm
                                ? `W promieniu ${radiusKm} km nie ma żadnej szkoły, więc pokazujemy najbliższe poza nim, od najbliższej.`
                                : 'W wybranym promieniu nie ma żadnej szkoły, więc pokazujemy najbliższe poza nim, od najbliższej.'}
                        </p>
                    )}

                    {schools.map((school) => (
                        <SchoolCard
                            key={school.uuid}
                            school={school}
                            selectedCategory={categoryName}
                            selectedCourseMode={courseMode}
                            isCompared={comparison.isSelected(school.uuid)}
                            canCompare={
                                !comparison.isFull ||
                                comparison.isSelected(school.uuid)
                            }
                            onCompareChange={() => comparison.toggle(school)}
                        />
                    ))}
                </div>
            )}

            {categoryName && (
                <Pagination
                    totalItems={totalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            )}

            {/* The selection survives filtering and pagination, so a narrowed
                radius cannot quietly drop a school out of the comparison the
                learner assembled (L26-DISC-03). */}
            <SchoolComparisonBar
                selected={comparison.selected}
                onOpen={() => setIsComparisonOpen(true)}
                onClear={comparison.clear}
            />

            <SchoolComparisonSheet
                entries={comparison.entries}
                open={isComparisonOpen}
                onOpenChange={setIsComparisonOpen}
                onClear={() => {
                    comparison.clear();
                    setIsComparisonOpen(false);
                }}
            />
        </>
    );
};
