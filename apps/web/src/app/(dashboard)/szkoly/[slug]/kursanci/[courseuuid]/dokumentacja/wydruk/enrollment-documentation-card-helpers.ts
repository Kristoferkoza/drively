import { formatMinutesDuration, formatNumber } from '@/lib/formatters/number';
import type {
    EnrollmentDocumentationCompletenessIssue,
    EnrollmentDocumentationCompletenessStatus,
} from '@/lib/lesson/schemas/documentation-export';
import { EMPTY_VALUE } from '@/lib/print/text';
import { safeGet } from '@/utils/safe-get';

const COMPLETENESS_ISSUE_SEVERITY_ORDER: Record<string, number> = {
    blocked: 0,
    warning: 1,
};

const COMPLETENESS_ISSUE_SEVERITY_LABELS: Record<string, string> = {
    blocked: 'Blokujące',
    warning: 'Ostrzeżenie',
};

/** Blocking issues lead, so a clerk sees what stops the export before the advisory ones. */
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

interface CompletenessIssueGroup {
    key: string;
    subject: string;
    issues: EnrollmentDocumentationCompletenessIssue[];
}

/**
 * The gaps of one lesson sit together under its date, as on the paper card,
 * after the ones of the school and the course; blocking gaps lead each group.
 */
export const groupEnrollmentDocumentationCompletenessIssues = (
    issues: EnrollmentDocumentationCompletenessIssue[],
): {
    general: EnrollmentDocumentationCompletenessIssue[];
    lessons: CompletenessIssueGroup[];
} => {
    const lessons = new Map<string, CompletenessIssueGroup>();
    for (const issue of issues) {
        if (!issue.subject) continue;
        const key = `${issue.recordType}:${issue.recordId}`;
        const group = lessons.get(key) ?? {
            key,
            subject: issue.subject,
            issues: [],
        };
        group.issues.push(issue);
        lessons.set(key, group);
    }

    return {
        general: sortEnrollmentDocumentationCompletenessIssues(
            issues.filter((issue) => !issue.subject),
        ),
        lessons: [...lessons.values()].map((group) => ({
            ...group,
            issues: sortEnrollmentDocumentationCompletenessIssues(group.issues),
        })),
    };
};

export const formatEnrollmentDocumentationCompletenessIssueSeverityLabel = (
    severity: string,
): string => safeGet(COMPLETENESS_ISSUE_SEVERITY_LABELS, severity) ?? severity;

/** Any non-ready status means the card is missing data an official export requires. */
export const isEnrollmentDocumentationCardDraft = (
    status: EnrollmentDocumentationCompletenessStatus,
): boolean => status !== 'ready';

export const formatTotalKilometers = (value: number | null): string =>
    value == null ? EMPTY_VALUE : `${formatNumber(value)} km`;

// The card is a fixed print template, so it keeps printing the zero parts.
export const formatTotalDuration = (totalMinutes: number): string =>
    formatMinutesDuration(totalMinutes, { keepZeroParts: true });
