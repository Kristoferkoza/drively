import type { SelectOption, SelectOptionInput } from './types';

/** The reset row reads as the closed field does when empty ("Wszyscy instruktorzy"), not "-". */
export const getClearOptionLabel = (
    clearOptionText: string | undefined,
    placeholder: string,
) => clearOptionText ?? placeholder;

export const normalizeOptions = (
    options: readonly SelectOptionInput[],
): SelectOption[] =>
    options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
