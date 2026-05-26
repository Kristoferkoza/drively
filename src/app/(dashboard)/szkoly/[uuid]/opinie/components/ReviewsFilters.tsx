'use client';

import { useState, type TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { FiltersSheet } from '@/components/FiltersSheet';
import { SearchInput } from '@/components/inputs/SearchInput';
import { SingleSelect, type SelectOption } from '@/components/select';
import { Label } from '@/components/ui/label';

import {
    reviewRatingOptions,
    reviewSortOptions,
    reviewStatusOptions,
} from '../lib/constants';
import type { SchoolReviewsSummary } from '../lib/schemas';

interface ReviewsFiltersProps {
    summary: SchoolReviewsSummary;
    startTransition: TransitionStartFunction;
}

export const ReviewsFilters = ({
    summary,
    startTransition,
}: ReviewsFiltersProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [{ szukaj, status, ocena, kategoria, sortowanie }, setFilters] =
        useQueryStates(
            {
                szukaj: parseAsString.withDefault(''),
                status: parseAsString.withDefault(''),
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
            label: `${category.code} - ${category.name} (${category.count})`,
        }),
    );

    const setSearch = (value: string | null) => {
        void setFilters({ szukaj: value || null, page: 0 });
    };

    const setStatus = (value: string | null) => {
        void setFilters({ status: value || null, page: 0 });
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

    const activeFiltersCount = [status, ocena, kategoria].filter(Boolean).length;

    const clearSheetFilters = () => {
        void setFilters({ status: null, ocena: null, kategoria: null, page: 0 });
    };

    return (
        <div className="space-y-3">
            <div className="space-y-2">
                <Label htmlFor="reviews-search" className="sr-only">
                    Szukaj opinii
                </Label>
                <SearchInput
                    id="reviews-search"
                    placeholder="Szukaj autora lub treści opinii..."
                    value={szukaj}
                    onChange={(event) => setSearch(event.target.value)}
                    onClear={() => setSearch(null)}
                    className="w-full"
                />
            </div>

            <div className="flex min-w-0 items-center gap-2">
                <SingleSelect
                    label="Sortowanie"
                    showLabel={false}
                    showClearOption={false}
                    options={reviewSortOptions}
                    value={sortowanie}
                    onValueChange={setSortBy}
                    containerClassName="w-44"
                />

                <FiltersSheet
                    open={isOpen}
                    onOpenChange={setIsOpen}
                    activeFiltersCount={activeFiltersCount}
                    onClear={clearSheetFilters}
                >
                    <SingleSelect
                        label="Status"
                        placeholder="Wybierz status"
                        options={reviewStatusOptions}
                        value={status}
                        onValueChange={setStatus}
                        containerClassName="w-full"
                    />

                    <SingleSelect
                        label="Ocena"
                        placeholder="Wybierz ocenę"
                        options={reviewRatingOptions}
                        value={ocena}
                        onValueChange={setRating}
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
                </FiltersSheet>
            </div>
        </div>
    );
};
