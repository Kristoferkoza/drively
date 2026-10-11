type AttendanceState = Record<string, string>;

/** No entry yet: not an answer, so it is neither counted nor sent. */
export const UNMARKED = 'UNMARKED';

export const countMarked = (statuses: AttendanceState) =>
    Object.values(statuses).filter((status) => status !== UNMARKED).length;

/** A bulk mark changes the rows on screen; a search hides the rest from it, not only from view. */
export const markVisible = (
    statuses: AttendanceState,
    visibleUuids: ReadonlySet<string>,
    status: string,
): AttendanceState =>
    Object.fromEntries(
        Object.entries(statuses).map(([uuid, current]) => [
            uuid,
            visibleUuids.has(uuid) ? status : current,
        ]),
    );

/**
 * Saving a sheet with no entry and nothing saved before changes nothing, so it
 * is said instead of answered with a success that recorded nobody.
 */
export const savesNothing = (
    statuses: AttendanceState,
    savedEntryCount: number,
) => countMarked(statuses) === 0 && savedEntryCount === 0;
