export const getStringValue = (formData: FormData, name: string): string => {
    const value = formData.get(name);
    return typeof value === 'string' ? value.trim() : '';
};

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
