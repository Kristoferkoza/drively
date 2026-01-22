import type { SelectOption, SelectOptionInput } from './types';

export const normalizeOptions = (
    options: readonly SelectOptionInput[],
): SelectOption[] =>
    options.map((o) => (typeof o === 'string' ? { value: o, label: o } : o));
