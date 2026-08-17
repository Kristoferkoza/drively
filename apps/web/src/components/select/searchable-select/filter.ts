import type { SearchableOption } from './types';

// Folds the Polish alphabet down to ASCII so "lotwa" finds "Łotwa" and "zaba"
// finds "Żaba". The combining marks fall out under NFD; the crossed L is a single
// code point and does not, so it is replaced first.
const fold = (text: string) =>
    text.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');

/**
 * Options matching what somebody typed. The label matches anywhere in it, so a
 * surname finds a person listed by full name; the hint matches from the start and
 * only on digits, because a hint is an identifier and its beginning is what
 * people know ("+48", a registration, a category).
 *
 * An empty query is not a filter.
 */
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
            (digits !== '' &&
                option.hint !== undefined &&
                option.hint.replace(/\D/g, '').startsWith(digits)),
    );
};
