export const EMPTY_VALUE = '-';

/** Trimmed text, or the "-" placeholder when the value is empty or blank. */
export const formatOptionalText = (value?: string | null): string => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : EMPTY_VALUE;
};
