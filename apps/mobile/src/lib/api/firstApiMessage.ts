// DRF answers a serializer error as a field map, a raised `ValidationError` as a
// bare list, and a permission error as `{detail}`. A client reading only `detail`
// swallows the other two. Its own module, so the client and helpers avoid a cycle.
//
// A booking conflict is `{conflicts: [{field, message}]}`, and `field` comes first
// in that object, so reading values in order handed the learner "enrollmentUuid".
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
        const { message } = data as { message?: unknown };
        if (typeof message === 'string' && message) return message;

        for (const value of Object.values(data)) {
            const found = firstApiMessage(value);
            if (found) return found;
        }
    }

    return null;
}
