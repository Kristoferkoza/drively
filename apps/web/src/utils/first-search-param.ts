/** A repeated query parameter arrives as a list; the page reads its first value. */
export const firstSearchParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);
