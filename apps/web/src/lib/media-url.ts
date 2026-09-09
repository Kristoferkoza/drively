const getPublicApiUrl = () =>
    process.env.NEXT_PUBLIC_API_URL ||
    process.env.NEXT_PUBLIC_PUBLIC_API_URL ||
    '';

const MEDIA_PREFIX = '/media/';

/** The `/media/...` part of an address, or null when it points somewhere else. */
const getMediaPath = (value: string): string | null => {
    if (value.startsWith(MEDIA_PREFIX)) return value;
    if (!/^https?:\/\//i.test(value)) return null;

    try {
        const url = new URL(value);
        return url.pathname.startsWith(MEDIA_PREFIX)
            ? `${url.pathname}${url.search}`
            : null;
    } catch {
        return null;
    }
};

// `next.config.ts` proxies `/media/*`, so uploads are same-origin and `next/image`
// treats them as local. The backend stores what `build_absolute_uri` saw, though,
// so a cover saved against a localhost host threw during server rendering.
export const resolveMediaUrl = (value?: string | null): string => {
    const normalized = value?.trim();
    if (!normalized) return '';

    const mediaPath = getMediaPath(normalized);
    if (mediaPath) return mediaPath;

    if (normalized.startsWith('http://') || normalized.startsWith('https://')) {
        return normalized;
    }
    if (!normalized.startsWith('/')) return normalized;

    const apiUrl = getPublicApiUrl();
    if (!apiUrl) return normalized;

    return new URL(normalized, apiUrl).toString();
};
