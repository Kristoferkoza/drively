import { foldPolish as fold } from '@/lib/fold-polish';

import type { SearchableOption } from './types';

// Label and search text match anywhere, so a surname finds a full name; the hint
// matches only digits from the start, because its beginning is what people know.
export const filterSearchableOptions = <T extends SearchableOption>(
    options: readonly T[],
    query: string,
): readonly T[] => {
    const trimmed = query.trim();

    if (!trimmed) {
        return options;
    }

    const text = fold(trimmed);
    const digits = trimmed.replace(/\D/g, '');

    return options.filter(
        (option) =>
            fold(option.label).includes(text) ||
            (option.searchText !== undefined &&
                fold(option.searchText).includes(text)) ||
            (digits !== '' &&
                option.hint !== undefined &&
                option.hint.replace(/\D/g, '').startsWith(digits)),
    );
};
