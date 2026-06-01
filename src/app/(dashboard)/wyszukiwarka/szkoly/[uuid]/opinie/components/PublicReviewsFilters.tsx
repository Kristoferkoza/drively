'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { EntitySearchFilters } from '@/components/entity/filters';
import { SingleSelect, type SelectOption } from '@/components/select';

import type { PublicReviewsSummary } from '../../lib/schemas';
import { publicReviewSortOptions } from '../lib/constants';
import { PublicReviewsRatingStarsFilter } from './PublicReviewsRatingStarsFilter';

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
                page: parseAsIndex.withDefault(0),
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

    const setSearch = (value: string | null) => {
        void setFilters({ szukaj: value || null, page: 0 });
    };

    const setRating = (value: string | null) => {
        void setFilters({ ocena: value || null, page: 0 });
    };

    const setCategory = (value: string | null) => {
        void setFilters({ kategoria: value || null, page: 0 });
    };

    const setSortBy = (value: string | null) => {
        void setFilters({ sortowanie: value || 'date-desc', page: 0 });
    };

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
            <PublicReviewsRatingStarsFilter
                value={ocena}
                onValueChange={setRating}
            />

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
