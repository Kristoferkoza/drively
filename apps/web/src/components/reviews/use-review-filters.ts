'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsIndex, useQueryStates, type ParserMap } from 'nuqs';

import {
    createFilterValueSetter,
    createNullableFilterSetter,
} from '@/components/entity/filters';

import { reviewListParsers } from './searchParams';

// The school panel adds its moderation `status`; the public profile has none.
export const useReviewFilters = <Extra extends ParserMap>(
    startTransition: TransitionStartFunction,
    extraParsers: Extra = {} as Extra,
) => {
    const [filters, setFilters] = useQueryStates(
        {
            ...reviewListParsers,
            strona: parseAsIndex.withDefault(0),
            ...extraParsers,
        },
        {
            shallow: false,
            limitUrlUpdates: debounce(200),
            startTransition,
        },
    );

    return {
        filters,
        setFilters,
        setSearch: createNullableFilterSetter(setFilters, 'szukaj'),
        setRating: createNullableFilterSetter(setFilters, 'ocena'),
        setCategory: createNullableFilterSetter(setFilters, 'kategoria'),
        setSortBy: createFilterValueSetter(setFilters, 'sortowanie', {
            emptyValue: 'date-desc',
        }),
    };
};
