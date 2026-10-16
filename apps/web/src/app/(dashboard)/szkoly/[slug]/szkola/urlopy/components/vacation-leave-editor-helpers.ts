import type { AvailabilityChangePreview } from '@/lib/availability';
import { schoolRoutes } from '@/lib/routes';
import { describePermissionGrant } from '@/lib/work-permissions';
import { formatCountPl } from '@/utils/pluralize-pl';

export type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

export interface VacationConfirmation {
    rangeLabel: string;
    calendarDaysCount: number;
    skippedWorkingDaysCount: number;
    skippedWorkingDates: string[];
    preview: AvailabilityChangePreview;
}

export type VacationConflictLesson =
    AvailabilityChangePreview['conflictingLessons'][number];

// Shown when the reader can neither move nor cancel a conflicting lesson.
export const VACATION_CONFLICT_OWNER_NOTE = `Przełożenie albo odwołanie jazdy wykonuje biuro szkoły, czyli osoba z uprawnieniem ${describePermissionGrant('canManageLessons')}.`;

// The panel has no page for one lesson, so a conflict opens the upcoming list filtered by its student.
export const getConflictLessonHref = (
    schoolSlug: string,
    studentName: string,
) =>
    `${schoolRoutes.lessonTab.format({
        schoolSlug,
        tab: 'nadchodzace',
    })}?szukaj=${encodeURIComponent(studentName)}`;

export const getVacationSummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, {
        one: 'zakres',
        few: 'zakresy',
        many: 'zakresów',
    });
