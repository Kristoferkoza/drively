import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    describePracticeHoursReconciliation,
    formatEnrollmentDocumentationCompletenessIssueSeverityLabel,
    formatTotalDuration,
    formatTotalKilometers,
    getDocumentationCardBadges,
    groupEnrollmentDocumentationCompletenessIssues,
    isEnrollmentDocumentationCardDraft,
    sortEnrollmentDocumentationCompletenessIssues,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/[courseuuid]/dokumentacja/wydruk/enrollment-documentation-card-helpers';
import type { EnrollmentDocumentationCompletenessIssue } from '@/lib/lesson/schemas/documentation-export';

const issue = (
    overrides: Partial<EnrollmentDocumentationCompletenessIssue>,
): EnrollmentDocumentationCompletenessIssue => ({
    code: 'CODE',
    severity: 'warning',
    recordType: 'official_entry',
    recordId: '1',
    subject: '',
    detail: '',
    message: 'Wiadomość testowa.',
    ...overrides,
});

// The card shows "Wersja robocza" exactly when the completeness validator did not return
// "ready", the same condition that renders the badge in the preview.
describe('isEnrollmentDocumentationCardDraft', () => {
    it('does not mark the card as a draft when the documentation is complete', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('ready'), false);
    });

    it('marks the card as a draft for the warning status', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('warning'), true);
    });

    it('marks the card as a draft for the blocked status', () => {
        assert.equal(isEnrollmentDocumentationCardDraft('blocked'), true);
    });
});

describe('formatTotalDuration', () => {
    it('formats full hours and minutes', () => {
        assert.equal(formatTotalDuration(125), '2 godz. 5 min');
    });

    it('formats zero minutes as no time', () => {
        assert.equal(formatTotalDuration(0), '0 godz. 0 min');
    });
});

describe('formatTotalKilometers', () => {
    it('returns an empty value when there are no kilometers', () => {
        assert.equal(formatTotalKilometers(null), '-');
    });

    it('formats kilometers with the unit', () => {
        assert.equal(formatTotalKilometers(42), '42 km');
    });
});

// Strona kontrolna z ostrzezeniami musi eksponowac problemy blokujace przed
// tymi, ktore sa jedynie ostrzezeniem, zeby osoba drukujaca od razu widziala
// powod, dla ktorego dokument nie moze zostac oznaczony jako "gotowy".
describe('sortEnrollmentDocumentationCompletenessIssues', () => {
    it('puts blocking issues before warnings', () => {
        const warning = issue({ severity: 'warning', message: 'Ostrzezenie' });
        const blocked = issue({ severity: 'blocked', message: 'Blokada' });

        const sorted = sortEnrollmentDocumentationCompletenessIssues([
            warning,
            blocked,
        ]);

        assert.deepEqual(
            sorted.map((item) => item.message),
            ['Blokada', 'Ostrzezenie'],
        );
    });

    it('keeps the order of issues with the same severity', () => {
        const first = issue({ severity: 'blocked', message: 'Pierwszy' });
        const second = issue({ severity: 'blocked', message: 'Drugi' });

        const sorted = sortEnrollmentDocumentationCompletenessIssues([
            first,
            second,
        ]);

        assert.deepEqual(
            sorted.map((item) => item.message),
            ['Pierwszy', 'Drugi'],
        );
    });

    it('does not mutate the input array', () => {
        const original = [
            issue({ severity: 'warning', message: 'Ostrzezenie' }),
            issue({ severity: 'blocked', message: 'Blokada' }),
        ];

        sortEnrollmentDocumentationCompletenessIssues(original);

        assert.equal(original[0]?.message, 'Ostrzezenie');
    });
});

describe('formatEnrollmentDocumentationCompletenessIssueSeverityLabel', () => {
    it('translates the blocked severity into a Polish label', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'blocked',
            ),
            'Blokujące',
        );
    });

    it('translates the warning severity into a Polish label', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'warning',
            ),
            'Ostrzeżenie',
        );
    });

    it('returns the original value for an unknown severity', () => {
        assert.equal(
            formatEnrollmentDocumentationCompletenessIssueSeverityLabel(
                'unknown',
            ),
            'unknown',
        );
    });
});

describe('groupEnrollmentDocumentationCompletenessIssues', () => {
    const lessonGap = (
        recordId: string,
        code: string,
        severity: string,
    ): EnrollmentDocumentationCompletenessIssue =>
        issue({
            code,
            severity,
            recordId,
            subject: `Jazda ${recordId}`,
            detail: code,
        });

    it('puts the school and course gaps first and each lesson gap under its lesson', () => {
        const groups = groupEnrollmentDocumentationCompletenessIssues([
            lessonGap('1', 'MISSING_KILOMETERS', 'warning'),
            issue({ code: 'MISSING_SCHOOL_HEADER_DATA', severity: 'blocked' }),
            lessonGap('2', 'MISSING_INSTRUCTOR_SIGNATURE', 'blocked'),
            lessonGap('1', 'MISSING_STUDENT_SIGNATURE', 'blocked'),
        ]);

        assert.deepEqual(
            groups.general.map((item) => item.code),
            ['MISSING_SCHOOL_HEADER_DATA'],
        );
        assert.deepEqual(
            groups.lessons.map((group) => [
                group.subject,
                group.issues.map((item) => item.code),
            ]),
            [
                [
                    'Jazda 1',
                    ['MISSING_STUDENT_SIGNATURE', 'MISSING_KILOMETERS'],
                ],
                ['Jazda 2', ['MISSING_INSTRUCTOR_SIGNATURE']],
            ],
        );
    });
});

describe('describePracticeHoursReconciliation', () => {
    const unitsGap = (subject: string) =>
        issue({
            code: 'INCONSISTENT_PRACTICE_UNITS',
            severity: 'blocked',
            subject,
        });

    it('says the books agree when they do', () => {
        assert.equal(describePracticeHoursReconciliation(true, []), 'Zgodne');
    });

    it('names the entry whose units broke the agreement', () => {
        assert.equal(
            describePracticeHoursReconciliation(false, [
                unitsGap('Jazda z 02.10.2026, 10:00'),
            ]),
            'Niezgodne: Jazda z 02.10.2026, 10:00 ma jednostki niezgodne z godzinami jazdy',
        );
    });

    it('counts several such entries and points at the control page', () => {
        assert.equal(
            describePracticeHoursReconciliation(false, [
                unitsGap('A'),
                unitsGap('B'),
            ]),
            'Niezgodne: 2 wpisy mają jednostki niezgodne z godzinami jazdy, zobacz stronę kontrolną',
        );
    });

    it('keeps sending the reader after missing entries when no units are off', () => {
        assert.equal(
            describePracticeHoursReconciliation(false, []),
            'Niezgodne, sprawdź brakujące wpisy w oficjalnej dokumentacji',
        );
    });
});

describe('getDocumentationCardBadges', () => {
    it('speaks in the status-system tones while the counters agree', () => {
        assert.deepEqual(getDocumentationCardBadges('ready', true), [
            { label: 'Gotowa', variant: 'success' },
        ]);
        assert.deepEqual(getDocumentationCardBadges('warning', true), [
            { label: 'Z ostrzeżeniami', variant: 'warning' },
        ]);
        assert.deepEqual(getDocumentationCardBadges('blocked', true), [
            { label: 'Niekompletna', variant: 'destructive' },
        ]);
    });

    it('keeps a complete record ready and names the counter mismatch beside it', () => {
        // A 12-hour counter against one documented lesson: every entry is
        // complete, so the record is ready, and the card still shows the gap.
        assert.deepEqual(getDocumentationCardBadges('ready', false), [
            { label: 'Gotowa', variant: 'success' },
            { label: 'Niezgodne', variant: 'warning' },
        ]);
    });

    it('names the mismatch beside any other gap rather than hiding either', () => {
        const labels = (status: 'warning' | 'blocked') =>
            getDocumentationCardBadges(status, false).map(
                (badge) => badge.label,
            );
        assert.deepEqual(labels('warning'), ['Z ostrzeżeniami', 'Niezgodne']);
        assert.deepEqual(labels('blocked'), ['Niekompletna', 'Niezgodne']);
    });
});
