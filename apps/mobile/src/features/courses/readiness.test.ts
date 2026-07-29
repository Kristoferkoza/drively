import {
    DOCUMENT_STATUS,
    outstandingDocuments,
    type CourseDocument,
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
