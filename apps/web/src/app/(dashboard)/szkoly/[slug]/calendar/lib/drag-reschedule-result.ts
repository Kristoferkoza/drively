import {
    collectApiErrorCodes,
    collectApiErrorMessages,
} from '@/lib/api-errors';

export type DragRescheduleResult =
    | { status: 'success' }
    | { status: 'needs_availability' }
    | { status: 'error'; message: string };

const DEFAULT_ERROR =
    'Nie udało się zmienić terminu jazdy. Spróbuj ponownie za chwilę.';

const hasAvailabilityCode = (body: unknown): boolean =>
    collectApiErrorCodes(body).includes('outside_instructor_availability');

/** Maps the PATCH reschedule response into the drag dialog's discriminated result. */
export const mapDragRescheduleResponse = (
    ok: boolean,
    body: unknown,
): DragRescheduleResult => {
    if (ok) return { status: 'success' };
    if (hasAvailabilityCode(body)) return { status: 'needs_availability' };
    return {
        status: 'error',
        message: collectApiErrorMessages(body).join(' ') || DEFAULT_ERROR,
    };
};
