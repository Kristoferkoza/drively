import { previewMyAvailabilityDateExceptionsAction } from '../../lib/availability-actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionHelpers';
import { buildDateExceptionsFormData } from '../../szkola/moj-grafik/components/date-exceptions/dateExceptionPlanning';

/**
 * Asks the backend what the given set of exceptions would do before anything is
 * written, because shrinking availability over a planned lesson has to be
 * refused rather than saved and undone. Returns the message to show the
 * instructor, or null when saving is safe.
 */
export const findDateExceptionBlocker = async ({
    schoolSlug,
    exceptions,
    lessonConflictMessage,
}: {
    schoolSlug: string;
    exceptions: EditableAvailabilityDateException[];
    lessonConflictMessage: string;
}): Promise<string | null> => {
    const preview = await previewMyAvailabilityDateExceptionsAction(
        buildDateExceptionsFormData(schoolSlug, exceptions),
    );

    // A failed preview blocks the save whether or not the action named a
    // reason, so the fallback is what makes null mean "nothing is wrong".
    if (preview.success === false) {
        return preview.message || 'Nie udało się sprawdzić grafiku.';
    }

    return preview.preview.hasLessonConflicts ? lessonConflictMessage : null;
};
