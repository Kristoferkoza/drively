import { formatNumber } from '@/lib/formatters/number';
import type { EnrollmentDocumentationCompletenessStatus } from '@/lib/lesson/documentation-schemas';

export const EMPTY_VALUE = '-';

/**
 * DOC-002 slice 2/2 replaced the naive isComplete flag with the authoritative
 * completeness validator. Any non-"ready" status means the card is missing
 * data required for an official export, so the print preview must show the
 * "Wersja robocza" (draft) label whenever the status is not "ready".
 */
export const isEnrollmentDocumentationCardDraft = (
    status: EnrollmentDocumentationCompletenessStatus,
): boolean => status !== 'ready';

export const formatOptionalText = (value?: string | null): string => {
    const trimmed = value?.trim();
    return trimmed ? trimmed : EMPTY_VALUE;
};

export const formatTotalKilometers = (value: number | null): string =>
    value == null ? EMPTY_VALUE : `${formatNumber(value)} km`;

export const formatTotalDuration = (totalMinutes: number): string => {
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    return `${hours} godz. ${minutes} min`;
};

export const formatTotalPracticeUnits = (value: number): string => {
    const formatted = new Intl.NumberFormat('pl-PL', {
        minimumFractionDigits: value % 1 === 0 ? 0 : 2,
        maximumFractionDigits: 2,
    }).format(value);

    return `${formatted} godz.`;
};
