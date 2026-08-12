/**
 * The first sentence out of a DRF error body, whatever shape it took.
 *
 * DRF answers a serializer error as `{"field": ["..."]}`, a raised
 * `ValidationError("...")` as a bare `["..."]`, and a permission error as
 * `{"detail": "..."}`. A client that only reads `detail` swallows the other two,
 * which are usually the only sentence saying what actually went wrong.
 *
 * Lives in its own module (no `ApiError` dependency) so both the low-level fetch
 * client and the higher-level error-message helpers can use it without an import
 * cycle.
 */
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
