import { previewMyAvailabilityDateExceptionsAction } from '../../lib/actions';
import type { EditableAvailabilityDateException } from '../../szkola/moj-grafik/components/date-exceptions/date-exception-helpers';
import { buildDateExceptionsFormData } from '../../szkola/moj-grafik/components/date-exceptions/date-exception-planning';

/** Asked before anything is written: shrinking availability over a planned lesson must be refused. */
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
        return (
            preview.message ||
            'Nie udało się sprawdzić grafiku. Spróbuj ponownie za chwilę.'
        );
    }

    return preview.preview.hasLessonConflicts ? lessonConflictMessage : null;
};
