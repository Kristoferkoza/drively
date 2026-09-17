import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getDriverZoneMoves } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import type {
    CourseDocument,
    CourseReadiness,
} from '@/lib/course-readiness/schemas';

const NOW = new Date('2026-08-14T10:00:00Z');

const document = (overrides: Partial<CourseDocument> = {}): CourseDocument => ({
    uuid: '11111111-1111-4111-8111-111111111111',
    type: 'MEDICAL_CERTIFICATE',
    typeLabel: 'Orzeczenie lekarskie',
    typeDescription: '',
    status: 'MISSING',
    state: 'MISSING',
    required: true,
    documentNumber: '',
    note: '',
    verifiedAt: null,
    verifiedByName: '',
    updatedAt: new Date('2026-08-13T10:00:00Z'),
    validUntil: null,
    ...overrides,
});

const readiness = (documents: CourseDocument[]): CourseReadiness =>
    ({ documents }) as CourseReadiness;

type NextLesson = NonNullable<MyCourse['nextLesson']>;

/** Only the fields the moves read; the rest of a lesson is irrelevant here. */
const lesson = (fields: {
    uuid: string;
    status: NextLesson['status'];
    canAcceptProposal: boolean;
    confirmationDeadlineAt: Date | null;
}): NextLesson => fields as unknown as NextLesson;

const course = (overrides: Partial<MyCourse> = {}): MyCourse =>
    ({
        uuid: '22222222-2222-4222-8222-222222222222',
        status: 'ACTIVE',
        instructorAssignmentProposals: [],
        nextLesson: null,
        ...overrides,
    }) as MyCourse;

describe('getDriverZoneMoves', () => {
    it('has nothing to say without a course', () => {
        assert.deepEqual(
            getDriverZoneMoves({ readiness: null, course: null, now: NOW }),
            [],
        );
    });

    // QA-WEB-090: the panel picks the most recently closed course when
    // nothing is active, so it still has something to show, but that course
    // is not a source of tasks.
    it('has nothing to say once the picked course is closed', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course({ status: 'INACTIVE' }),
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('has nothing to say for a suspended course either', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course({ status: 'SUSPENDED' }),
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('stays silent when every required document is in', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document({ status: 'ACCEPTED' })]),
            course: course(),
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('asks for a missing document and points at the course formalities', () => {
        const [move] = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course(),
            now: NOW,
        });

        assert.equal(move?.title, 'Dostarcz dokument: Orzeczenie lekarskie');
        assert.equal(
            move?.href,
            '/moje-kursy/22222222-2222-4222-8222-222222222222/formalnosci',
        );
    });

    it('ignores a document the course does not require', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document({ required: false })]),
            course: course(),
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('repeats the school note when a document came back for correction', () => {
        const [move] = getDriverZoneMoves({
            readiness: readiness([
                document({
                    status: 'NEEDS_CORRECTION',
                    note: 'Skan jest nieczytelny.',
                }),
            ]),
            course: course(),
            now: NOW,
        });

        assert.equal(move?.reason, 'Skan jest nieczytelny.');
        assert.equal(move?.urgency, 'overdue');
    });

    it('puts a returned document before a document never delivered', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([
                document({ uuid: '33333333-3333-4333-8333-333333333333' }),
                document({
                    uuid: '44444444-4444-4444-8444-444444444444',
                    status: 'REJECTED',
                }),
            ]),
            course: course(),
            now: NOW,
        });

        assert.equal(
            moves[0]?.key,
            'document:44444444-4444-4444-8444-444444444444',
        );
    });

    it('never grows past three moves', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([
                document({ uuid: '55555555-5555-4555-8555-555555555551' }),
                document({ uuid: '55555555-5555-4555-8555-555555555552' }),
                document({ uuid: '55555555-5555-4555-8555-555555555553' }),
                document({ uuid: '55555555-5555-4555-8555-555555555554' }),
            ]),
            course: course(),
            now: NOW,
        });

        assert.equal(moves.length, 3);
    });

    it('asks for an answer to a pending instructor proposal', () => {
        const [move] = getDriverZoneMoves({
            readiness: null,
            course: course({
                instructorAssignmentProposals: [
                    {
                        uuid: '66666666-6666-4666-8666-666666666666',
                        status: 'PENDING',
                        proposedInstructorName: 'Magda Adamczyk',
                    },
                ] as unknown as MyCourse['instructorAssignmentProposals'],
            }),
            now: NOW,
        });

        assert.equal(move?.title, 'Odpowiedz na propozycję instruktora');
        assert.match(move?.reason ?? '', /Magda Adamczyk/);
    });

    it('marks a lesson confirmation whose deadline has passed as overdue', () => {
        const [move] = getDriverZoneMoves({
            readiness: null,
            course: course({
                nextLesson: lesson({
                    uuid: '77777777-7777-4777-8777-777777777777',
                    status: 'proposed',
                    canAcceptProposal: true,
                    confirmationDeadlineAt: new Date('2026-08-13T10:00:00Z'),
                }),
            }),
            now: NOW,
        });

        assert.equal(move?.title, 'Potwierdź termin jazdy');
        assert.equal(move?.urgency, 'overdue');
    });

    it('treats a confirmation deadline within a week as soon', () => {
        const [move] = getDriverZoneMoves({
            readiness: null,
            course: course({
                nextLesson: lesson({
                    uuid: '88888888-8888-4888-8888-888888888888',
                    status: 'proposed',
                    canAcceptProposal: true,
                    confirmationDeadlineAt: new Date('2026-08-16T10:00:00Z'),
                }),
            }),
            now: NOW,
        });

        assert.equal(move?.urgency, 'soon');
    });

    it('leaves a scheduled lesson alone, because it needs no answer', () => {
        const moves = getDriverZoneMoves({
            readiness: null,
            course: course({
                nextLesson: lesson({
                    uuid: '99999999-9999-4999-8999-999999999999',
                    status: 'scheduled',
                    canAcceptProposal: false,
                    confirmationDeadlineAt: null,
                }),
            }),
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });
});
