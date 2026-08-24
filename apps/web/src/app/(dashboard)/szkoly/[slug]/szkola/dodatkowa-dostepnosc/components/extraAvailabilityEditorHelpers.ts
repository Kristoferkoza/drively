import type {
    AvailabilityChangePreview,
    SchoolAvailability,
    SchoolHoursWarning,
} from '@/lib/availability';
import type { TimeRange } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralizePl';

import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/dateExceptionHelpers';
import {
    buildExtraAvailabilityDateExceptions,
    getHoursBetween,
} from '../../moj-grafik/components/date-exceptions/dateExceptionPlanning';

export type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

/**
 * Just the school's own weekly hours and date exceptions, for the
 * "school is normally closed this day" advisory. Deliberately narrower than
 * `SchoolAvailability`: the full type also carries every teaching
 * colleague's name, email and uuid, which this form has no use for and
 * should not ship to the client.
 */
export type SchoolWorkingHours = Pick<
    SchoolAvailability,
    'schoolAvailability' | 'schoolDateExceptions'
>;

type ExtraAvailabilityOverlapPreview =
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
    /**
     * Set when the requested term falls on a day/time the school's own
     * weekly hours (not the instructor's) mark closed. Advisory only: this
     * term is still saved as the instructor's own availability and does not
     * change the school's hours.
     */
    schoolHoursWarning?: SchoolHoursWarning | null;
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

/**
 * The backend preview is the only source of the split. It knows the standard
 * weekly hours the requested range collides with, and answers with the part
 * that is still worth saving; a range it reports as fully covered leaves
 * nothing to create. Without a matching overlap the request is saved as asked.
 */
export const resolveExtraAvailabilityExceptions = ({
    preview,
    date,
    from,
    to,
    note,
    requestedException,
}: {
    preview: AvailabilityChangePreview;
    date: string;
    from: string;
    to: string;
    note: string;
    requestedException: EditableAvailabilityDateException;
}): {
    exceptions: EditableAvailabilityDateException[];
    overlapPreview?: ExtraAvailabilityOverlapPreview;
} => {
    const overlapPreview = preview.extraAvailabilityOverlaps.find(
        (overlap) =>
            overlap.date === date &&
            overlap.requestedRange.from === from &&
            overlap.requestedRange.to === to,
    );

    if (overlapPreview?.isFullyCovered) {
        return { exceptions: [], overlapPreview };
    }

    const suggestedRanges = overlapPreview?.suggestedRanges ?? [];

    return {
        exceptions:
            suggestedRanges.length > 0
                ? buildExtraAvailabilityDateExceptions({
                      date,
                      ranges: suggestedRanges,
                      note,
                  })
                : [requestedException],
        overlapPreview,
    };
};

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
