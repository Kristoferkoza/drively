import type {
    AvailabilityChangePreview,
    SchoolAvailability,
    SchoolHoursWarning,
} from '@/lib/availability';
import type { TimeRange } from '@/lib/time';
import { formatCountPl } from '@/utils/pluralize-pl';

import type { EditableAvailabilityDateException } from '../../moj-grafik/components/date-exceptions/date-exception-helpers';
import {
    buildExtraAvailabilityDateExceptions,
    getHoursBetween,
} from '../../moj-grafik/components/date-exceptions/date-exception-planning';

/** Narrower than `SchoolAvailability`, which also carries colleagues' names and emails. */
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
    /** Advisory only: the term is still saved and the school's own hours do not change. */
    schoolHoursWarning?: SchoolHoursWarning | null;
}

export const getExtraAvailabilitySummaryLabel = (itemsCount: number) =>
    formatCountPl(itemsCount, {
        one: 'termin',
        few: 'terminy',
        many: 'terminów',
    });

export const getSuggestedHours = (ranges: TimeRange[]) =>
    ranges.reduce(
        (total, range) => total + getHoursBetween(range.from, range.to),
        0,
    );

/** The backend preview is the only source of the split; with no overlap the request is saved as asked. */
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

// The client checks the entries it holds; this is the backend refusing one it did not.
export const getExtraAvailabilityErrorMessage = ({
    message,
    codes,
}: {
    message: string;
    codes?: string[];
}) =>
    codes?.includes('availability_overlap')
        ? 'Wybrany termin pokrywa się z istniejącym wpisem. Zmień godziny albo usuń wcześniejszy wpis z listy.'
        : message;
