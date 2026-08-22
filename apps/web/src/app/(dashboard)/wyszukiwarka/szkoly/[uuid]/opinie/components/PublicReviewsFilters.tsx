'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import {
    EntitySearchFilters,
    createFilterValueSetter,
    createNullableFilterSetter,
} from '@/components/entity/filters';
import { RatingStarsFilter } from '@/components/reviews/RatingStarsFilter';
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
    const [{ szukaj, ocena, kategoria, sortowanie }, setFilters] =
        useQueryStates(
            {
                szukaj: parseAsString.withDefault(''),
                ocena: parseAsString.withDefault(''),
                kategoria: parseAsString.withDefault(''),
                sortowanie: parseAsString.withDefault('date-desc'),
                strona: parseAsIndex.withDefault(0),
            },
            {
                shallow: false,
                limitUrlUpdates: debounce(200),
                startTransition,
            },
        );

    const categoryOptions: SelectOption[] = summary.categoryCounts.map(
        (category) => ({
            value: category.code,
            label: `${category.code} (${category.count})`,
        }),
    );

    const setSearch = createNullableFilterSetter(setFilters, 'szukaj');
    const setRating = createNullableFilterSetter(setFilters, 'ocena');
    const setCategory = createNullableFilterSetter(setFilters, 'kategoria');
    const setSortBy = createFilterValueSetter(setFilters, 'sortowanie', {
        emptyValue: 'date-desc',
    });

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
