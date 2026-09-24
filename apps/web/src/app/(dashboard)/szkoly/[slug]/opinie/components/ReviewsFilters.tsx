'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsString } from 'nuqs';

import {
    EntitySearchFilters,
    createClearFiltersHandler,
    createNullableFilterSetter,
} from '@/components/entity/filters';
import { RatingStarsFilter } from '@/components/reviews/RatingStarsFilter';
import { useReviewFilters } from '@/components/reviews/use-review-filters';
import { SingleSelect, type SelectOption } from '@/components/select';

import { reviewSortOptions, reviewStatusOptions } from '../lib/constants';
import type { SchoolReviewsSummary } from '../lib/schemas';

interface ReviewsFiltersProps {
    summary: SchoolReviewsSummary;
    startTransition: TransitionStartFunction;
}

export const ReviewsFilters = ({
    summary,
    startTransition,
}: ReviewsFiltersProps) => {
    const {
        filters: { szukaj, status, ocena, kategoria, sortowanie },
        setFilters,
        setSearch,
        setRating,
        setCategory,
        setSortBy,
    } = useReviewFilters(startTransition, {
        status: parseAsString.withDefault(''),
    });

    const categoryOptions: SelectOption[] = summary.categoryCounts.map(
        (category) => ({
            value: category.code,
            label: `${category.code} - ${category.name} (${category.count})`,
        }),
    );

    const setStatus = createNullableFilterSetter(setFilters, 'status');

    const activeFiltersCount = [status, kategoria].filter(Boolean).length;

    const clearSheetFilters = createClearFiltersHandler(setFilters, {
        status: null,
        kategoria: null,
    });

    return (
        <EntitySearchFilters
            card={false}
            searchId="reviews-search"
            searchLabel="Szukaj opinii"
            searchPlaceholder="Szukaj autora lub treści opinii..."
            searchValue={szukaj}
            onSearchChange={setSearch}
            onSearchClear={() => setSearch(null)}
            activeFiltersCount={activeFiltersCount}
            onClearSheetFilters={clearSheetFilters}
            inlineControlsClassName="flex-col items-stretch sm:flex-row sm:flex-wrap sm:items-end"
            sheetFilters={
                <>
                    <SingleSelect
                        label="Status"
                        placeholder="Wybierz status"
                        options={reviewStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />

                    <SingleSelect
                        label="Kategoria"
                        placeholder="Wybierz kategorię"
                        options={categoryOptions}
                        value={kategoria}
                        onValueChange={setCategory}
                        containerClassName="w-full"
                    />
                </>
            }
        >
            <RatingStarsFilter value={ocena} onValueChange={setRating} />

            <SingleSelect
                label="Sortowanie"
                showClearOption={false}
                options={reviewSortOptions}
                value={sortowanie}
                onValueChange={setSortBy}
                containerClassName="w-full sm:w-44"
            />
        </EntitySearchFilters>
    );
};
