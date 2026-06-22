import type { AvailabilityChangePreview } from '@/lib/availability';
import type { TimeRange } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralizePl';

import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/dateExceptionHelpers';
import { getHoursBetween } from '../../moj-grafik/components/date-exceptions/dateExceptionPlanning';

export type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

export type ExtraAvailabilityOverlapPreview =
    AvailabilityChangePreview['extraAvailabilityOverlaps'][number];

export interface ExtraAvailabilityVacationConflict {
    date: string;
    from: string;
    to: string;
    vacations: EditableAvailabilityDateException[];
}

export interface ExtraAvailabilityExistingTermConflict {
    date: string;
    from: string;
    to: string;
    existingTerms: EditableAvailabilityDateException[];
}

export interface ExtraAvailabilityConfirmation {
    date: string;
    requestedFrom: string;
    requestedTo: string;
    requestedHours: number;
    savedRanges: TimeRange[];
    savedHours: number;
    preview: AvailabilityChangePreview;
    overlapPreview?: ExtraAvailabilityOverlapPreview;
}

export const getExtraAvailabilitySummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, {
        one: 'termin',
        few: 'terminy',
        many: 'terminów',
    });

export const formatHours = (hours: number) =>
    new Intl.NumberFormat('pl-PL', {
        maximumFractionDigits: 2,
        minimumFractionDigits: Number.isInteger(hours) ? 0 : 1,
    }).format(hours);

export const getSuggestedHours = (ranges: TimeRange[]) =>
    ranges.reduce(
        (total, range) => total + getHoursBetween(range.from, range.to),
        0,
    );

export const getExtraAvailabilityErrorMessage = (message: string) => {
    const normalizedMessage = message.toLowerCase();

    if (
        normalizedMessage.includes('nachodzi') ||
        normalizedMessage.includes('nakłada') ||
        normalizedMessage.includes('pokrywa')
    ) {
        return 'Wybrany termin pokrywa się z istniejącym wpisem. Zmień godziny albo usuń wcześniejszy wpis z listy.';
    }

    return message;
};
