// DRF answers a serializer error as `{"field": ["..."]}`, a raised
// `ValidationError` as a bare `["..."]`, and a permission error as
// `{"detail": "..."}`. A client that only reads `detail` swallows the other
// two, usually the only sentence saying what went wrong. Its own module with no
// `ApiError` dependency, so the fetch client and the helpers avoid a cycle.
export function firstApiMessage(data: unknown): string | null {
    if (typeof data === 'string') return data || null;

    if (Array.isArray(data)) {
        for (const entry of data) {
            const found = firstApiMessage(entry);
            if (found) return found;
        }
        return null;
    }

    if (data && typeof data === 'object') {
        for (const value of Object.values(data)) {
            const found = firstApiMessage(value);
            if (found) return found;
        }
    }

    return null;
}
