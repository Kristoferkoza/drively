'use client';

import type { TransitionStartFunction } from 'react';

import { parseAsIndex, parseAsString, useQueryStates } from 'nuqs';

import { createFilterValueSetter } from '@/components/entity/filters';

export interface TableSort {
    /** The order the backend applies when the address names none. */
    defaultValue: string;
    startTransition?: TransitionStartFunction;
}

export const useTableSort = ({ defaultValue, startTransition }: TableSort) => {
    const [{ sortowanie }, setParams] = useQueryStates(
        {
            sortowanie: parseAsString.withDefault(defaultValue),
            strona: parseAsIndex.withDefault(0),
        },
        { shallow: false, startTransition },
    );

    return [
        sortowanie,
        createFilterValueSetter(setParams, 'sortowanie', {
            emptyValue: defaultValue,
        }),
    ] as const;
};
