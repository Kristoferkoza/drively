import { type StudentDetail } from './api';
import {
    countBlockingFormalities,
    documentStatus,
    formatUnits,
    isMoneyWithheld,
    paymentStatus,
    sortFormalities,
} from './formalities';

type Document = StudentDetail['documents'][number];

const doc = (overrides: Partial<Document> = {}): Document => ({
    uuid: 'd-1',
    type: 'PKK',
    typeLabel: 'Profil kandydata na kierowcę',
    status: 'ACCEPTED',
    required: true,
    note: '',
    verifiedAt: null,
    verifiedByName: '',
    ...overrides,
});

describe('documentStatus', () => {
    it('separates a missing document from one awaiting a decision', () => {
        expect(documentStatus('MISSING').tone).toBe('destructive');
        expect(documentStatus('PENDING').tone).toBe('pending');
        expect(documentStatus('ACCEPTED').tone).toBe('success');
    });

    it('names an unknown status instead of rendering the raw key', () => {
        expect(documentStatus('SOMETHING_NEW')).toEqual({
            label: 'Nieznany',
            tone: 'default',
        });
    });
});

describe('sortFormalities', () => {
    it('puts a blocking required document first and a settled one last', () => {
        const sorted = sortFormalities([
            doc({ uuid: 'ok', status: 'ACCEPTED' }),
            doc({ uuid: 'waiting', status: 'PENDING' }),
            doc({ uuid: 'blocked', status: 'MISSING' }),
        ]);

        expect(sorted.map((d) => d.uuid)).toEqual(['blocked', 'waiting', 'ok']);
    });

    it('ranks an optional missing document below a supplied one', () => {
        // Nobody is waiting on an optional document, so it is not the next task.
        const sorted = sortFormalities([
            doc({ uuid: 'optional', status: 'MISSING', required: false }),
            doc({ uuid: 'waiting', status: 'RECEIVED' }),
        ]);

        expect(sorted.map((d) => d.uuid)).toEqual(['waiting', 'optional']);
    });

    it('keeps the backend order within a rank', () => {
        const sorted = sortFormalities([
            doc({ uuid: 'first', status: 'MISSING' }),
            doc({ uuid: 'second', status: 'REJECTED' }),
        ]);

        expect(sorted.map((d) => d.uuid)).toEqual(['first', 'second']);
    });

    it('does not mutate the input', () => {
        const documents = [
            doc({ uuid: 'ok', status: 'ACCEPTED' }),
            doc({ uuid: 'blocked', status: 'MISSING' }),
        ];
        sortFormalities(documents);
        expect(documents.map((d) => d.uuid)).toEqual(['ok', 'blocked']);
    });
});

describe('countBlockingFormalities', () => {
    it('counts only required documents that are actually in the way', () => {
        expect(
            countBlockingFormalities([
                doc({ status: 'MISSING' }),
                doc({ status: 'REJECTED' }),
                doc({ status: 'PENDING' }),
                doc({ status: 'ACCEPTED' }),
                doc({ status: 'MISSING', required: false }),
            ]),
        ).toBe(2);
    });

    it('reads a complete file as zero', () => {
        expect(countBlockingFormalities([doc(), doc()])).toBe(0);
    });

    it('sorts first exactly the documents it counts, an unknown status included', () => {
        const documents = [
            doc({ uuid: 'ok', status: 'ACCEPTED' }),
            doc({ uuid: 'new', status: 'SOMETHING_NEW' }),
            doc({ uuid: 'back', status: 'NEEDS_CORRECTION' }),
        ];
        const blocking = countBlockingFormalities(documents);

        expect(blocking).toBe(2);
        expect(
            sortFormalities(documents)
                .slice(0, blocking)
                .map((d) => d.uuid),
        ).toEqual(['new', 'back']);
    });
});

describe('paymentStatus', () => {
    it('treats a course with no payment as something to chase, not an error', () => {
        expect(paymentStatus('MISSING')).toEqual({
            label: 'Brak wpłat',
            tone: 'pending',
        });
    });

    it('reads a settled course as settled', () => {
        expect(paymentStatus('PAID').tone).toBe('success');
    });

    it('puts an overdue instalment above everything else', () => {
        expect(paymentStatus('OVERDUE')).toEqual({
            label: 'Zaległość',
            tone: 'destructive',
        });
    });
});

describe('isMoneyWithheld', () => {
    const payment = (amount: number | null) => ({
        status: 'SUCCEEDED',
        amount,
        refundedAmount: amount === null ? null : 0,
        paidAt: null,
        refundedAt: null,
    });

    it('detects a reader without the finance capability', () => {
        // The status survives, the amount does not.
        expect(isMoneyWithheld(payment(null))).toBe(true);
    });

    it('does not confuse a real zero with a withheld amount', () => {
        expect(isMoneyWithheld(payment(0))).toBe(false);
    });

    it('says nothing was withheld when there is no payment object at all', () => {
        expect(isMoneyWithheld(null)).toBe(false);
        expect(isMoneyWithheld(undefined)).toBe(false);
    });
});

describe('formatUnits', () => {
    it('drops the decimal for a whole number of hours', () => {
        expect(formatUnits(12)).toBe('12');
    });

    it('keeps the half hour a lesson unit actually is', () => {
        expect(formatUnits(12.5)).toBe('12,5');
    });

    it('formats zero as zero', () => {
        expect(formatUnits(0)).toBe('0');
    });
});
