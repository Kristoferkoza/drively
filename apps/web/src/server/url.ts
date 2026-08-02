export type QueryParamValue = string | number | boolean | undefined | null;
export type QueryParams = Record<string, QueryParamValue | QueryParamValue[]>;

const appendParam = (url: URL, key: string, value: QueryParamValue) => {
    if (value == null) return;
    if (typeof value === 'string' && !value.trim()) return;
    if (typeof value === 'number' && !Number.isFinite(value)) return;

    url.searchParams.append(key, String(value));
};

/**
 * Builds an absolute backend URL, dropping every param that carries no value:
 * null, undefined, a blank string and a non-finite number. An array appends one
 * entry per item under the same key.
 *
 * The base URL is passed in rather than read here, because the two fetchers
 * differ on purpose: the authenticated one resolves it once at module load, the
 * public ISR one reads it per call so a prerender without a backend still
 * renders (L26-RUN-01).
 */
export const buildBackendUrl = (
    baseUrl: string,
    path: string,
    params?: QueryParams,
): string => {
    const url = new URL(path, baseUrl);
    if (!params) return url.toString();

    Object.entries(params).forEach(([key, value]) => {
        if (Array.isArray(value)) {
            value.forEach((item) => appendParam(url, key, item));
        } else {
            appendParam(url, key, value);
        }
    });

    return url.toString();
};
