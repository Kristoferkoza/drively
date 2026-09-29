/** The element of a one-element list; a list of any other length has no single choice. */
export const onlyItem = <T>(list: readonly T[]): T | undefined =>
    list.length === 1 ? list[0] : undefined;
