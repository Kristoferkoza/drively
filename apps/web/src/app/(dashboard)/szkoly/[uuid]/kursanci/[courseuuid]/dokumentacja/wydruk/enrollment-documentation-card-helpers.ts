import { formatNumber } from '@/lib/formatters/number';
import type {
    EnrollmentDocumentationCompletenessIssue,
    EnrollmentDocumentationCompletenessStatus,
} from '@/lib/lesson/documentation-schemas';
import { safeGet } from '@/utils/safeGet';

export const EMPTY_VALUE = '-';

const COMPLETENESS_ISSUE_SEVERITY_ORDER: Record<string, number> = {
    blocked: 0,
    warning: 1,
};

const COMPLETENESS_ISSUE_SEVERITY_LABELS: Record<string, string> = {
    blocked: 'Blokujące',
    warning: 'Ostrzeżenie',
};

/**
 * The warning page must lead with the issues that block a final export, so a
 * clerk scanning the printout sees the reasons it cannot yet be marked
 * "gotowy" before the ones that are merely advisory. Unknown severities (none
 * exist today, but the contract is a plain string) sort last, preserving
 * their relative order rather than being dropped.
 */
export const sortEnrollmentDocumentationCompletenessIssues = (
    issues: EnrollmentDocumentationCompletenessIssue[],
): EnrollmentDocumentationCompletenessIssue[] =>
    [...issues].sort((a, b) => {
        const orderA =
            safeGet(COMPLETENESS_ISSUE_SEVERITY_ORDER, a.severity) ?? 99;
        const orderB =
            safeGet(COMPLETENESS_ISSUE_SEVERITY_ORDER, b.severity) ?? 99;
        return orderA - orderB;
    });

export const formatEnrollmentDocumentationCompletenessIssueSeverityLabel = (
    severity: string,
): string => safeGet(COMPLETENESS_ISSUE_SEVERITY_LABELS, severity) ?? severity;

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
