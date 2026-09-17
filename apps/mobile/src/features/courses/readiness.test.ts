import {
    DOCUMENT_STATE,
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
        state: 'MISSING',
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
        expect(DOCUMENT_STATE.DELIVERED.actionable).toBe(false);
        expect(DOCUMENT_STATE.ACCEPTED.actionable).toBe(false);

        expect(DOCUMENT_STATE.MISSING.actionable).toBe(true);
        expect(DOCUMENT_STATE.NEEDS_CORRECTION.actionable).toBe(true);
    });

    it('covers every state the backend can send', () => {
        // A missing entry would crash the row that reads DOCUMENT_STATE[state].
        expect(Object.keys(DOCUMENT_STATE).sort()).toEqual(
            ['ACCEPTED', 'DELIVERED', 'MISSING', 'NEEDS_CORRECTION'].sort(),
        );
    });
});

describe('documentReviewedLabel', () => {
    it('says nothing until the school has looked at the document', () => {
        expect(
            documentReviewedLabel(document({ verifiedAt: null })),
        ).toBeNull();
    });

    it.each(['NEEDS_CORRECTION', 'ACCEPTED', 'DELIVERED'] as const)(
        'reads as a neutral check, not an approval, for state %s',
        (state) => {
            // `verified_at` is set identically for accepted, corrected and rejected
            // documents, so a word that reads as confirmation under a rejection
            // reason tells the learner the opposite of what happened.
            const label = documentReviewedLabel(
                document({ state, verifiedAt: '2026-08-17T10:00:00Z' }),
            );

            expect(label).toBe('Sprawdzony: 17.08.2026');
        },
    );
});

describe('outstandingDocuments', () => {
    it('lists only what the learner still has to deliver', () => {
        const outstanding = outstandingDocuments([
            document({ uuid: 'missing', state: 'MISSING' }),
            document({ uuid: 'pending', state: 'DELIVERED' }),
            document({ uuid: 'correction', state: 'NEEDS_CORRECTION' }),
            document({ uuid: 'accepted', state: 'ACCEPTED' }),
        ]);

        expect(outstanding.map((item) => item.uuid)).toEqual([
            'missing',
            'correction',
        ]);
    });

    it('ignores documents the course does not require', () => {
        const outstanding = outstandingDocuments([
            document({ uuid: 'optional', state: 'MISSING', required: false }),
        ]);

        expect(outstanding).toEqual([]);
    });
});

describe('readinessBadgeLabel', () => {
    it('renames the missing-documents badge once nothing is left for the learner', () => {
        // Every document is PENDING, so `documents_ready` is false while nothing is
        // outstanding. The raw label would contradict the same screen's caption.
        const label = readinessBadgeLabel(
            readiness({
                status: 'MISSING_DOCUMENTS',
                badgeLabel: 'Brakuje dokumentów',
                documents: [
                    document({ uuid: 'pkk', state: 'DELIVERED' }),
                    document({ uuid: 'medical', state: 'DELIVERED' }),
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
                    document({ uuid: 'pkk', state: 'MISSING' }),
                    document({ uuid: 'medical', state: 'DELIVERED' }),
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
                    documents: [document({ uuid: 'pkk', state: 'ACCEPTED' })],
                }),
            ),
        ).toBe('Gotowy do egzaminu');

        expect(
            readinessBadgeLabel(
                readiness({
                    status: 'MISSING_LESSONS',
                    badgeLabel: 'Brakuje jazd',
                    documents: [document({ uuid: 'pkk', state: 'ACCEPTED' })],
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

    it('hides a genuinely not-required item (e.g. an internal exam the school does not hold)', () => {
        const visible = visibleReadinessItems([
            readinessItem({
                key: 'internalTheoryExam',
                status: 'NOT_REQUIRED',
            }),
        ]);

        expect(visible).toEqual([]);
    });

    // An empty attendance register reports NO_DATA, not NOT_REQUIRED. This screen
    // has no action for either case, so it hides both; the web checklist is where
    // the distinction is shown to staff.
    it('hides a "no data yet" item the same way as a not-required one', () => {
        const visible = visibleReadinessItems([
            readinessItem({ key: 'theoryAttendance', status: 'NO_DATA' }),
        ]);

        expect(visible).toEqual([]);
    });
});
