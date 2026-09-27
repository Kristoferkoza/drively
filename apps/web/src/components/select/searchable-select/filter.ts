import type { SearchableOption } from './types';

// Folds the Polish alphabet down to ASCII so "lotwa" finds "Łotwa" and "zaba"
// finds "Żaba". The combining marks fall out under NFD; the crossed L is a single
// code point and does not, so it is replaced first.
const fold = (text: string) =>
    text.toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[̀-ͯ]/g, '');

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
