// DRF answers a serializer error as a field map, a raised `ValidationError` as a
// bare list, and a permission error as `{detail}`. A client reading only `detail`
// swallows the other two. Its own module, so the client and helpers avoid a cycle.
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
