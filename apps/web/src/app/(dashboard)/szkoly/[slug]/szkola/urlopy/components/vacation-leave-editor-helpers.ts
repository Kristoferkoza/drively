import type { AvailabilityChangePreview } from '@/lib/availability';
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

export const getVacationSummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, {
        one: 'zakres',
        few: 'zakresy',
        many: 'zakresów',
    });
