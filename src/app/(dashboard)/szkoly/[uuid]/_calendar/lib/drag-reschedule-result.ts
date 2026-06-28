export type DragRescheduleResult =
    | { status: 'success' }
    | { status: 'needs_availability' }
    | { status: 'error'; message: string };

const DEFAULT_ERROR = 'Nie udało się zmienić terminu jazdy.';

const extractMessage = (body: unknown): string => {
    if (body && typeof body === 'object') {
        const record = body as Record<string, unknown>;
        if (typeof record.detail === 'string') return record.detail;
        const conflicts = record.conflicts;
        if (
            Array.isArray(conflicts) &&
            conflicts[0] !== null &&
            typeof conflicts[0] === 'object'
        ) {
            const first = conflicts[0] as Record<string, unknown>;
            if (typeof first.message === 'string') return first.message;
        }
    }
    return DEFAULT_ERROR;
};

const hasAvailabilityCode = (body: unknown): boolean => {
    if (!body || typeof body !== 'object') return false;
    const availability = (body as Record<string, unknown>).availability;
    return (
        Array.isArray(availability) &&
        availability.includes('outside_instructor_availability')
    );
};

/** Maps the PATCH reschedule response into the drag dialog's discriminated result. */
export const mapDragRescheduleResponse = (
    ok: boolean,
    body: unknown,
): DragRescheduleResult => {
    if (ok) return { status: 'success' };
    if (hasAvailabilityCode(body)) return { status: 'needs_availability' };
    return { status: 'error', message: extractMessage(body) };
};
