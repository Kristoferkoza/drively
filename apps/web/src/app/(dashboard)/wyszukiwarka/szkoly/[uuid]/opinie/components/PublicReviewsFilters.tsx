'use client';

import type { TransitionStartFunction } from 'react';

import { EntitySearchFilters } from '@/components/entity/filters';
import { RatingStarsFilter } from '@/components/reviews/RatingStarsFilter';
import { useReviewFilters } from '@/components/reviews/use-review-filters';
import type { PublicReviewsSummary } from '@/components/school-profile/schemas';
import { SingleSelect, type SelectOption } from '@/components/select';

import { publicReviewSortOptions } from '../lib/constants';

interface PublicReviewsFiltersProps {
    summary: PublicReviewsSummary;
    startTransition: TransitionStartFunction;
}

export const PublicReviewsFilters = ({
    summary,
    startTransition,
}: PublicReviewsFiltersProps) => {
    const {
        filters: { szukaj, ocena, kategoria, sortowanie },
        setSearch,
        setRating,
        setCategory,
        setSortBy,
    } = useReviewFilters(startTransition);

    const categoryOptions: SelectOption[] = summary.categoryCounts.map(
        (category) => ({
            value: category.code,
            label: `${category.code} (${category.count})`,
        }),
    );

    return (
        <EntitySearchFilters
            searchId="public-reviews-search"
            searchLabel="Szukaj opinii"
            searchPlaceholder="Szukaj autora lub treści opinii..."
            searchValue={szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:flex-wrap sm:items-end"
        >
            <RatingStarsFilter value={ocena} onValueChange={setRating} />

            <SingleSelect
                label="Kategoria"
                placeholder="Wybierz kategorię"
                options={categoryOptions}
                value={kategoria}
                onValueChange={setCategory}
                containerClassName="w-full sm:w-72"
            />

            <SingleSelect
                label="Sortowanie"
                showClearOption={false}
                options={publicReviewSortOptions}
                value={sortowanie}
                onValueChange={setSortBy}
                containerClassName="w-full sm:w-44"
            />
        </EntitySearchFilters>
    );
};
