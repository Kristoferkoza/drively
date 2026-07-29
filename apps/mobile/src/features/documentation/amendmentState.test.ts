import {
    canRequestFor,
    groupAmendments,
    validateAmendment,
} from './amendmentState';
import { type LessonAmendment } from './api';

const amendment = (
    overrides: Partial<LessonAmendment> = {},
): LessonAmendment => ({
    uuid: 'amendment-1',
    status: 'pending',
    statusLabel: 'Oczekuje',
    fieldName: 'officialTopic',
    fieldLabel: 'Temat oficjalny',
    newValue: 'Jazda w ruchu miejskim',
    reason: 'Literówka w temacie.',
    requestedByName: 'Adam Instruktor',
    resolvedByName: '',
    resolutionNote: '',
    resolvedAt: null,
    createdAt: '2026-07-29T11:00:00+02:00',
    ...overrides,
});

describe('validateAmendment', () => {
    it('accepts a complete request', () => {
        expect(
            validateAmendment({
                fieldName: 'officialTopic',
                newValue: 'Nowy temat',
                reason: 'Wpisano zły temat przy zamykaniu jazdy.',
            }),
        ).toBeNull();
    });

    it('asks for a real sentence, not the word "poprawka"', () => {
        // The backend takes any non-blank reason. Somebody reads this later to
        // decide whether the change was legitimate, and one word tells them
        // nothing - that is the whole point of the trail.
        expect(
            validateAmendment({
                fieldName: 'officialTopic',
                newValue: 'Nowy temat',
                reason: 'poprawka',
            }),
        ).toMatch(/pełnym zdaniem/);
    });

    it('refuses a request with no field or no value', () => {
        expect(
            validateAmendment({
                fieldName: '',
                newValue: 'x',
                reason: 'Dostatecznie długi powód.',
            }),
        ).toMatch(/Wybierz pole/);
        expect(
            validateAmendment({
                fieldName: 'officialTopic',
                newValue: '   ',
                reason: 'Dostatecznie długi powód.',
            }),
        ).toMatch(/nową wartość/);
    });
});

describe('groupAmendments', () => {
    it('separates what the school still owes an answer to', () => {
        const groups = groupAmendments([
            amendment({ uuid: 'a', status: 'pending' }),
            amendment({ uuid: 'b', status: 'approved' }),
            amendment({ uuid: 'c', status: 'rejected' }),
        ]);

        expect(groups.pending.map((item) => item.uuid)).toEqual(['a']);
        expect(groups.settled).toHaveLength(2);
    });

    it('reads settled ones newest first', () => {
        const groups = groupAmendments([
            amendment({
                uuid: 'old',
                status: 'approved',
                createdAt: '2026-07-01T10:00:00+02:00',
            }),
            amendment({
                uuid: 'new',
                status: 'approved',
                createdAt: '2026-07-28T10:00:00+02:00',
            }),
        ]);

        expect(groups.settled.map((item) => item.uuid)).toEqual(['new', 'old']);
    });
});

describe('canRequestFor', () => {
    it('allows one open request per field, no more', () => {
        // Two pending corrections to the same field leave the school picking
        // one, and the loser stays in the record as a rejected change nobody
        // meant to make.
        const pending = [amendment({ fieldName: 'officialTopic' })];

        expect(canRequestFor('officialTopic', pending)).toBe(false);
        expect(canRequestFor('kilometers', pending)).toBe(true);
    });

    it('reopens a field once its request is settled', () => {
        const settled = [
            amendment({ fieldName: 'officialTopic', status: 'rejected' }),
        ];

        expect(canRequestFor('officialTopic', settled)).toBe(true);
    });
});
