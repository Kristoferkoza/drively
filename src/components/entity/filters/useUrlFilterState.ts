'use client';

import type { TransitionStartFunction } from 'react';

import { debounce, parseAsString, useQueryState } from 'nuqs';

interface UseUrlStringFilterOptions {
    key: string;
    defaultValue?: string;
    startTransition: TransitionStartFunction;
    debounceMs?: number;
}

/**
 * Creates a string URL filter that always triggers a server refresh.
 */
export const useUrlStringFilter = ({
    key,
    defaultValue = '',
    startTransition,
    debounceMs,
}: UseUrlStringFilterOptions) => {
    const parser = parseAsString.withDefault(defaultValue);
    const options = parser.withOptions({
        shallow: false,
        startTransition,
        ...(debounceMs
            ? {
                  limitUrlUpdates: debounce(debounceMs),
              }
            : {}),
    });

    return useQueryState(key, options);
};
