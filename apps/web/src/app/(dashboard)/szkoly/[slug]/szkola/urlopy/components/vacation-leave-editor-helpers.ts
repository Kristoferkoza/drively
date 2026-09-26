import type { AvailabilityChangePreview } from '@/lib/availability';
import { getPermissionLabel } from '@/lib/work-permissions';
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
export const VACATION_CONFLICT_OWNER_NOTE = `Przełożyć albo odwołać tę jazdę może osoba z uprawnieniem „${getPermissionLabel('canManageLessons')}”.`;

export const getVacationSummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, {
        one: 'zakres',
        few: 'zakresy',
        many: 'zakresów',
    });
