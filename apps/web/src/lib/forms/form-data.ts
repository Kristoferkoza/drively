export const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

export const getOptionalStringValue = (
    formData: FormData,
    name: string,
): string | undefined => getStringValue(formData, name) || undefined;

export const HONEYPOT_FIELD_NAME = 'website';

// A field hidden from humans; its sender gets a success, since a bot told about a failure retries without it.
export const isHoneypotFilled = (formData: FormData): boolean =>
    getStringValue(formData, HONEYPOT_FIELD_NAME) !== '';

export const getStringArrayValue = (
    formData: FormData,
    name: string,
): string[] =>
    formData
        .getAll(name)
        .filter((value): value is string => typeof value === 'string')
        .map((value) => value.trim())
        .filter(Boolean);

export const getBooleanValue = (formData: FormData, name: string): boolean => {
    const value = formData.get(name);
    return value === 'true' || value === 'on';
};

// Absent rather than false when the form did not offer the box at all.
export const getOptionalBooleanValue = (
    formData: FormData,
    name: string,
): boolean | undefined =>
    formData.has(name) ? getBooleanValue(formData, name) : undefined;

export const getFormArrayIndexes = (
    formData: FormData,
    fieldName: string,
): number[] => {
    const indexes = new Set<number>();
    const prefix = `${fieldName}.`;

    for (const key of formData.keys()) {
        if (!key.startsWith(prefix)) continue;

        const [index] = key.slice(prefix.length).split('.');
        const numericIndex = Number(index);

        if (!Number.isInteger(numericIndex) || numericIndex < 0) continue;

        indexes.add(numericIndex);
    }

    return [...indexes].sort((first, second) => first - second);
};
