'use client';

import { useState, useTransition } from 'react';

import {
    parseAsString,
    parseAsStringLiteral,
    useQueryState,
    useQueryStates,
} from 'nuqs';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { Pagination } from '@/components/pagination';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';
import { SchoolListFilters } from '@/components/school-search/filters/SchoolsListFilters';
import { getAllSchoolFiltersResetPatch } from '@/components/school-search/reset-patches';
import { useSchoolComparison } from '@/components/school-search/results/use-school-comparison';
import type {
    DrivingSchool,
    SearchCity,
} from '@/components/school-search/schemas';
import { schoolSearchQueryParsers } from '@/components/school-search/searchParams';

import { CATEGORY_VALUES, type LicenseCategory } from '@/lib/category';
import {
    useFunnelImpressions,
    useFunnelStep,
} from '@/lib/funnel/use-funnel-step';

import { SchoolCard } from './SchoolCard';
import { SchoolComparisonBar } from './SchoolComparisonBar';
import { SchoolComparisonSheet } from './SchoolComparisonSheet';

interface SchoolListProps {
    schools: DrivingSchool[];
    totalCount: number;
    categories: LicenseCategory[];
    cities: SearchCity[];
    capabilities: SchoolSearchCapabilities;
    /** The radius matched nothing and the backend ignored it. */
    locationWidened: boolean;
}

/** Below this a comparison bar is noise: two schools compare by looking. */
const defaultQueryValues = new Map(
    Object.entries(schoolSearchQueryParsers).map(([key, parser]) => [
        key,
        parser.defaultValue,
    ]),
);

const MIN_SCHOOLS_TO_COMPARE = 3;

export const SchoolsList = ({
    schools,
    totalCount,
    categories,
    cities,
    capabilities,
    locationWidened,
}: SchoolListProps) => {
    const [pending, startTransition] = useTransition();

    const [categoryName] = useQueryState(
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

    // One step per distinct result set: category, count and whether it was empty.
    // The key falls back to a word, because a null key silenced the whole top of
    // the funnel on the public catalogue, the surface that forces no category.
    const funnelCategoryKey = categoryName ?? 'wszystkie';

    useFunnelStep(
        schools.length === 0 ? 'SEARCH_NO_RESULTS' : 'SEARCH_RESULTS',
        `${funnelCategoryKey}:${totalCount}`,
        { category: categoryName ?? undefined },
    );

    // One row per school on the page, in one request. Without it a
    // school can be told how many people opened it but never how many saw it,
    // which is the step where most of them are actually lost.
    useFunnelImpressions(
        'SCHOOL_LISTED',
        `${funnelCategoryKey}:${schools.map((s) => s.uuid).join(',')}`,
        schools.map((school) => school.uuid),
        categoryName ?? undefined,
    );

    const [isComparisonOpen, setIsComparisonOpen] = useState(false);
    const comparison = useSchoolComparison(categoryName);

    // Comparison needs a category to have a column worth comparing, and enough
    // rows for the reading to be harder than the tool. Offering it for two
    // results is a bar across the screen to save nobody any work.
    const isComparisonOffered =
        Boolean(categoryName) && schools.length >= MIN_SCHOOLS_TO_COMPARE;

    // The empty state only needs to know that the learner narrowed the search
    // somehow, so any filter away from its default counts.
    const [queryState, setQueryState] = useQueryStates(
        schoolSearchQueryParsers,
        { shallow: false, startTransition },
    );
    const hasFiltersBeyondCategory = Object.entries(queryState).some(
        ([key, value]) =>
            key !== 'kategoria' &&
            key !== 'strona' &&
            value !== defaultQueryValues.get(key),
    );

    return (
        <>
            <SchoolListFilters
                categories={categories}
                cities={cities}
                startTransition={startTransition}
            />

            {schools.length === 0 ? (
                // Blaming the category for an empty page sent the learner to
                // change it, when what actually matched nothing was a name, a
                // city or a price they had typed themselves.
                <EmptyState
                    title="Nie znaleźliśmy pasujących szkół"
                    description={
                        hasFiltersBeyondCategory
                            ? 'Żadna szkoła nie pasuje do wszystkich wybranych filtrów. Spróbuj poszerzyć wyszukiwanie.'
                            : 'Nie mamy jeszcze aktywnych, zweryfikowanych ofert w tym miejscu.'
                    }
                    action={
                        hasFiltersBeyondCategory ? (
                            <EmptyStateAction
                                onClick={() =>
                                    void setQueryState(
                                        getAllSchoolFiltersResetPatch(),
                                    )
                                }
                            >
                                Wyczyść filtry
                            </EmptyStateAction>
                        ) : undefined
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

                    {schools.map((school, index) => (
                        <SchoolCard
                            key={school.uuid}
                            school={school}
                            // Only the first: it is the one above the fold and
                            // the one the largest-paint measurement lands on.
                            coverPriority={index === 0}
                            capabilities={capabilities}
                            selectedCategory={categoryName}
                            selectedCourseMode={courseMode}
                            isCompared={comparison.isSelected(school.uuid)}
                            canCompare={
                                !comparison.isFull ||
                                comparison.isSelected(school.uuid)
                            }
                            // Absent, not disabled: a greyed-out checkbox
                            // labelled "Porównanie jest pełne" would be lying
                            // about why it cannot be used.
                            onCompareChange={
                                isComparisonOffered
                                    ? () => comparison.toggle(school)
                                    : undefined
                            }
                        />
                    ))}
                </div>
            )}

            <Pagination
                totalItems={totalCount}
                pending={pending}
                startTransition={startTransition}
            />

            {/* The selection survives filtering and pagination, so a narrowed
                radius cannot quietly drop a school out of the comparison the
                learner assembled. */}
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
