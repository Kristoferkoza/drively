export const splitCsv = (value: string) =>
    value
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);

export const uniq = <T>(arr: T[]) => Array.from(new Set(arr));

export const parseCsvUnique = (value: string) => uniq(splitCsv(value));
