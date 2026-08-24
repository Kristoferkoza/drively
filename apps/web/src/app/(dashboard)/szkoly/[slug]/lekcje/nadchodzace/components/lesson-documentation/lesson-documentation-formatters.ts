import { formatDateTime } from '@/lib/formatters/date';
import { formatNumber, formatPracticeHours } from '@/lib/formatters/number';
import { EMPTY_VALUE, formatOptionalText } from '@/lib/print/text';

export { EMPTY_VALUE, formatOptionalText };
export const PROGRESS_EMPTY_VALUE = 'none';

export const formatOptionalNumber = (value?: number | null): string =>
    value == null ? EMPTY_VALUE : formatNumber(value);

export const formatPracticeUnits = formatPracticeHours;

export const formatNullablePracticeUnits = (value: number | null): string =>
    value == null ? EMPTY_VALUE : formatPracticeUnits(value);

// Practice units are the same 60-minute unit the backend divides by
// (`calculate_practice_units_from_time_range`,
// apps/backend/apps/schools/services/lessons.py) and the same one this panel
// renders elsewhere via `formatPracticeUnits`. The field's hint used to claim
// a 45-minute unit that nothing in the product computes (QA-WEB-012): an
// instructor following it overstated logged hours by a third.
const PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES = 90;
const MINUTES_PER_PRACTICE_UNIT = 60;

export const getPracticeUnitsFieldDescription = (): string => {
    const exampleUnits =
        PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES / MINUTES_PER_PRACTICE_UNIT;
    return `Np. ${formatNumber(exampleUnits)} dla ${PRACTICE_UNITS_EXAMPLE_DURATION_MINUTES} minut przy jednostce ${MINUTES_PER_PRACTICE_UNIT}-minutowej.`;
};

export const formatSignatureMethod = (value?: string | null): string => {
    const trimmed = value?.trim();
    if (!trimmed) return '';

    switch (trimmed) {
        case 'PAPER':
        case 'paper':
            return 'papierowo';
        case 'QUALIFIED_SIGNATURE':
        case 'qualified_signature':
            return 'podpis kwalifikowany';
        case 'SESSION_CONFIRMATION':
        case 'session_confirmation':
            return 'potwierdzenie w sesji';
        case 'TRUSTED_PROFILE':
        case 'trusted_profile':
            return 'profil zaufany';
        default:
            return trimmed;
    }
};

export const formatSignature = (
    signedAt: Date | null,
    method: string,
): string => {
    if (!signedAt) return 'Oczekuje';

    const methodLabel = formatSignatureMethod(method);
    return methodLabel
        ? `${formatDateTime(signedAt)} · ${methodLabel}`
        : formatDateTime(signedAt);
};

export const formatLock = (
    lockedAt: Date | null,
    lockedByName: string,
): string => {
    if (!lockedAt) return 'Nie zablokowano';

    return lockedByName
        ? `${formatDateTime(lockedAt)} · ${lockedByName}`
        : formatDateTime(lockedAt);
};
