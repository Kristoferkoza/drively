'use client';

import type { TransitionStartFunction } from 'react';

import {
    debounce,
    parseAsIndex,
    parseAsString,
    useQueryStates,
    type ParserMap,
} from 'nuqs';

import {
    createFilterValueSetter,
    createNullableFilterSetter,
} from '@/components/entity/filters';

const reviewFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    ocena: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('date-desc'),
    strona: parseAsIndex.withDefault(0),
};

// The school panel adds its moderation `status`; the public profile has none.
export const useReviewFilters = <Extra extends ParserMap>(
    startTransition: TransitionStartFunction,
    extraParsers: Extra = {} as Extra,
) => {
    const [filters, setFilters] = useQueryStates(
        { ...reviewFilterParsers, ...extraParsers },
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
