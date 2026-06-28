const getPublicApiUrl = () =>
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_PUBLIC_API_URL ||
    '';

export const resolveMediaUrl = (value?: string | null): string => {
    const normalized = value?.trim();
    if (!normalized) return '';
    if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
        return normalized;
    }
    if (!normalized.startsWith('/')) return normalized;

    const apiUrl = getPublicApiUrl();
    if (!apiUrl) return normalized;

    return new URL(normalized, apiUrl).toString();
};
