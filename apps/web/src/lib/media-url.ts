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

/**
 * The address the browser should load a media file from.
 *
 * `next.config.ts` proxies `/media/*` to the backend so uploads are same-origin:
 * `next/image` then treats them as local files instead of a remote host it has
 * to allow-list. The backend, however, stores what `build_absolute_uri` saw, so
 * the same school can carry a relative logo and a cover pinned to whatever host
 * the upload happened to arrive on. A cover saved as `http://localhost:8000/...`
 * made the school list throw during server rendering, because that host is not
 * in the image allow-list.
 *
 * Anything under `/media/` is therefore reduced back to the path, and the host
 * stored in the database stops deciding whether the picture loads. Addresses
 * outside `/media/` (a CDN, an Unsplash cover) are left exactly as they are.
 */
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
