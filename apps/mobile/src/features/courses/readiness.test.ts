import {
    DOCUMENT_STATUS,
    documentReviewedLabel,
    outstandingDocuments,
    readinessBadgeLabel,
    visibleReadinessItems,
    type CourseDocument,
    type CourseReadiness,
    type CourseReadinessItem,
} from './readiness';

const document = (overrides: Partial<CourseDocument>): CourseDocument =>
    ({
        uuid: 'doc-1',
        type: 'PKK',
        typeLabel: 'Profil kandydata na kierowcę',
        typeDescription: '',
        status: 'MISSING',
        required: true,
        documentNumber: '',
        note: '',
        verifiedAt: null,
        ...overrides,
    }) as CourseDocument;

const readinessItem = (
    overrides: Partial<CourseReadinessItem>,
): CourseReadinessItem =>
    ({
        key: 'item',
        label: 'Pozycja',
        description: '',
        status: 'MISSING',
        required: true,
        automatic: true,
        ...overrides,
    }) as CourseReadinessItem;

const readiness = (overrides: Partial<CourseReadiness>): CourseReadiness =>
    ({
        status: 'IN_PROGRESS',
        badgeLabel: 'W trakcie',
        theoryExamReady: false,
        practicalExamReady: false,
        pkkNumber: '',
        items: [],
        documents: [],
        ...overrides,
    }) as CourseReadiness;

describe('document statuses', () => {
    it('separates "we are looking at it" from "we are waiting for you"', () => {
        // Painting both the same way turns the list into homework the learner
        // has already done.
        expect(DOCUMENT_STATUS.PENDING.actionable).toBe(false);
        expect(DOCUMENT_STATUS.RECEIVED.actionable).toBe(false);
        expect(DOCUMENT_STATUS.ACCEPTED.actionable).toBe(false);

        expect(DOCUMENT_STATUS.MISSING.actionable).toBe(true);
        expect(DOCUMENT_STATUS.NEEDS_CORRECTION.actionable).toBe(true);
        expect(DOCUMENT_STATUS.REJECTED.actionable).toBe(true);
    });

    it('covers every status the backend can send', () => {
        // A missing entry would crash the row that reads DOCUMENT_STATUS[status].
        expect(Object.keys(DOCUMENT_STATUS).sort()).toEqual(
            [
                'ACCEPTED',
                'MISSING',
                'NEEDS_CORRECTION',
                'PENDING',
                'RECEIVED',
                'REJECTED',
            ].sort(),
        );
    });
});

describe('documentReviewedLabel', () => {
    it('says nothing until the school has looked at the document', () => {
        expect(
            documentReviewedLabel(document({ verifiedAt: null })),
        ).toBeNull();
    });

    it.each(['NEEDS_CORRECTION', 'REJECTED', 'ACCEPTED', 'PENDING'] as const)(
        'reads as a neutral check, not an approval, for status %s',
        (status) => {
            // "Zweryfikowany" reads as a positive confirmation, and `write.py`
            // sets `verified_at` identically for accepted, corrected and
            // rejected documents. Printing it right under a rejection reason
            // told the learner the opposite of what happened, so the wording
            // has to stay neutral regardless of status, matching the
            // staff-facing FormalitiesCard's "Sprawdzony".
            const label = documentReviewedLabel(
                document({ status, verifiedAt: '2026-08-17T10:00:00Z' }),
            );

            expect(label).toBe('Sprawdzony: 17.08.2026');
        },
    );
});

describe('outstandingDocuments', () => {
    it('lists only what the learner still has to deliver', () => {
        const outstanding = outstandingDocuments([
            document({ uuid: 'missing', status: 'MISSING' }),
            document({ uuid: 'pending', status: 'PENDING' }),
            document({ uuid: 'correction', status: 'NEEDS_CORRECTION' }),
            document({ uuid: 'accepted', status: 'ACCEPTED' }),
        ]);

        expect(outstanding.map((item) => item.uuid)).toEqual([
            'missing',
            'correction',
        ]);
    });

    it('ignores documents the course does not require', () => {
        const outstanding = outstandingDocuments([
            document({ uuid: 'optional', status: 'MISSING', required: false }),
        ]);

        expect(outstanding).toEqual([]);
    });
});

describe('readinessBadgeLabel', () => {
    it('renames the missing-documents badge once nothing is left for the learner', () => {
        // Every document is PENDING: `documents_ready` is still false because
        // none is ACCEPTED yet, but `outstandingDocuments` is empty because
        // PENDING is not actionable. The raw "Brakuje dokumentów" label would
        // contradict the same screen's "nic Cię nie blokuje" caption here.
        const label = readinessBadgeLabel(
            readiness({
                status: 'MISSING_DOCUMENTS',
                badgeLabel: 'Brakuje dokumentów',
                documents: [
                    document({ uuid: 'pkk', status: 'PENDING' }),
                    document({ uuid: 'medical', status: 'PENDING' }),
                ],
            }),
        );

        expect(label).toBe('Dokumenty w weryfikacji');
    });

    it('keeps the backend label while a document still needs the learner', () => {
        const label = readinessBadgeLabel(
            readiness({
                status: 'MISSING_DOCUMENTS',
                badgeLabel: 'Brakuje dokumentów',
                documents: [
                    document({ uuid: 'pkk', status: 'MISSING' }),
                    document({ uuid: 'medical', status: 'PENDING' }),
                ],
            }),
        );

        expect(label).toBe('Brakuje dokumentów');
    });

    it('passes every other status through unchanged', () => {
        expect(
            readinessBadgeLabel(
                readiness({
                    status: 'READY_FOR_PRACTICAL_EXAM',
                    badgeLabel: 'Gotowy do egzaminu',
                    documents: [document({ uuid: 'pkk', status: 'ACCEPTED' })],
                }),
            ),
        ).toBe('Gotowy do egzaminu');

        expect(
            readinessBadgeLabel(
                readiness({
                    status: 'MISSING_LESSONS',
                    badgeLabel: 'Brakuje jazd',
                    documents: [document({ uuid: 'pkk', status: 'ACCEPTED' })],
                }),
            ),
        ).toBe('Brakuje jazd');
    });
});

describe('visibleReadinessItems', () => {
    it('keeps items the learner still has to complete or already finished', () => {
        const visible = visibleReadinessItems([
            readinessItem({ key: 'practice', status: 'MISSING' }),
            readinessItem({ key: 'firstAid', status: 'COMPLETED' }),
        ]);

        expect(visible.map((item) => item.key)).toEqual([
            'practice',
            'firstAid',
        ]);
    });

    it('hides a genuinely not-required item (e.g. guardian consent for an adult)', () => {
        const visible = visibleReadinessItems([
            readinessItem({ key: 'guardian_consent', status: 'NOT_REQUIRED' }),
        ]);

        expect(visible).toEqual([]);
    });

    // QA-DESIGN-042: an empty theory-attendance register reports NO_DATA, not
    // NOT_REQUIRED. This screen has no action to offer for either case, so it
    // hides NO_DATA the same way, the web checklist is where the distinction
    // is shown to school staff.
    it('hides a "no data yet" item the same way as a not-required one', () => {
        const visible = visibleReadinessItems([
            readinessItem({ key: 'theoryAttendance', status: 'NO_DATA' }),
        ]);

        expect(visible).toEqual([]);
    });
});
