import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
    MyCourse,
    MyCourseLessonCard,
} from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getDriverZoneMoves } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import type { CourseExam } from '@/lib/course-exams/schemas';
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
        exams: [],
        installments: {
            installments: [],
            overdueAmount: 0,
        } as unknown as MyCourse['installments'],
        ...overrides,
    }) as MyCourse;

describe('getDriverZoneMoves', () => {
    it('has nothing to say without a course', () => {
        assert.deepEqual(
            getDriverZoneMoves({
                readiness: null,
                course: null,
                lessonCards: [],
                now: NOW,
            }),
            [],
        );
    });

    // With nothing active the panel shows the most recently closed course,
    // but that course is not a source of tasks.
    it('has nothing to say once the picked course is closed', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course({ status: 'INACTIVE' }),
            lessonCards: [],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('has nothing to say for a suspended course either', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course({ status: 'SUSPENDED' }),
            lessonCards: [],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('stays silent when every required document is in', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document({ status: 'ACCEPTED' })]),
            course: course(),
            lessonCards: [],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('asks for a missing document and points at the course formalities', () => {
        const [move] = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course(),
            lessonCards: [],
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
            lessonCards: [],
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
            lessonCards: [],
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
            lessonCards: [],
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
            lessonCards: [],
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
                        expiresAt: new Date('2026-08-20T10:00:00Z'),
                    },
                ] as unknown as MyCourse['instructorAssignmentProposals'],
            }),
            lessonCards: [],
            now: NOW,
        });

        assert.equal(move?.title, 'Odpowiedz na propozycję instruktora');
        assert.match(move?.reason ?? '', /Magda Adamczyk/);
        assert.equal(move?.urgency, 'soon');
        assert.deepEqual(move?.dueAt, new Date('2026-08-20T10:00:00Z'));
        // The date is when the answer is due, and the link lands on the card that takes it.
        assert.equal(move?.dueLabel, 'Odpowiedz do');
        assert.equal(
            move?.href,
            '/moje-kursy/22222222-2222-4222-8222-222222222222#propozycja-instruktora',
        );
    });

    it('puts a proposal about to expire above an overdue document', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document({ status: 'NEEDS_CORRECTION' })]),
            course: course({
                instructorAssignmentProposals: [
                    {
                        uuid: '77777777-7777-4777-8777-777777777777',
                        status: 'PENDING',
                        proposedInstructorName: 'Magda Adamczyk',
                        expiresAt: new Date('2026-08-15T09:00:00Z'),
                    },
                ] as unknown as MyCourse['instructorAssignmentProposals'],
            }),
            lessonCards: [],
            now: NOW,
        });

        assert.equal(moves[0]?.title, 'Odpowiedz na propozycję instruktora');
        assert.equal(moves[0]?.urgency, 'expiring');
        assert.equal(moves[1]?.urgency, 'overdue');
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
            lessonCards: [],
            now: NOW,
        });

        assert.equal(move?.title, 'Potwierdź termin jazdy');
        assert.equal(move?.urgency, 'overdue');
        // Where the accept and decline buttons are, scrolled to rather than somewhere on the page.
        assert.equal(
            move?.href,
            '/moje-kursy/22222222-2222-4222-8222-222222222222#najblizsza-jazda',
        );
        assert.equal(move?.dueLabel, 'Potwierdź do');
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
            lessonCards: [],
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
            lessonCards: [],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    describe('exams', () => {
        const exam = (fields: Partial<CourseExam> = {}): CourseExam =>
            ({
                uuid: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
                examKind: 'STATE',
                examType: 'PRACTICAL',
                status: 'SCHEDULED',
                scheduledAt: new Date('2026-08-18T09:00:00Z'),
                createdAt: new Date('2026-08-01T09:00:00Z'),
                ...fields,
            }) as CourseExam;

        it('names the nearest scheduled exam with its date', () => {
            const [move] = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            uuid: 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb',
                            examKind: 'INTERNAL',
                            examType: 'THEORY',
                            scheduledAt: new Date('2026-08-16T09:00:00Z'),
                        }),
                        exam(),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(move?.title, 'Egzamin wewnętrzny z teorii');
            assert.deepEqual(move?.dueAt, new Date('2026-08-16T09:00:00Z'));
            assert.match(
                move?.reason ?? '',
                /Szczegóły masz na zakładce Egzaminy/,
            );
            assert.equal(move?.urgency, 'soon');
            assert.equal(
                move?.href,
                '/moje-kursy/22222222-2222-4222-8222-222222222222/egzaminy',
            );
        });

        it('after a failed internal exam offers extra lessons without blame and no official link', () => {
            const [move] = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            examKind: 'INTERNAL',
                            status: 'FAILED',
                            scheduledAt: new Date('2026-08-10T09:00:00Z'),
                        }),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(
                move?.title,
                'Kolejne podejście do egzaminu wewnętrznego',
            );
            assert.match(move?.reason ?? '', /dodatkowe jazdy/);
            assert.doesNotMatch(move?.reason ?? '', /nie zdał|Twoja wina|błąd/);
            assert.equal(move?.actionLabel, 'Napisz do szkoły');
            assert.equal(move?.officialLink, undefined);
        });

        it('puts a fresh failure above the next booked exam', () => {
            const moves = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
                            examKind: 'INTERNAL',
                            examType: 'THEORY',
                            status: 'FAILED',
                            scheduledAt: new Date('2026-08-12T09:00:00Z'),
                        }),
                        exam(),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(
                moves[0]?.title,
                'Kolejne podejście do egzaminu wewnętrznego',
            );
            assert.equal(moves[0]?.urgency, 'overdue');
            assert.equal(moves[1]?.title, 'Egzamin praktyczny w WORD');
        });

        it('after a failed state exam also links the official booking site', () => {
            const [move] = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            status: 'FAILED',
                            scheduledAt: new Date('2026-08-10T09:00:00Z'),
                        }),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(move?.title, 'Kolejne podejście do egzaminu w WORD');
            assert.equal(
                move?.href,
                '/moje-kursy/22222222-2222-4222-8222-222222222222/wiadomosci',
            );
            assert.equal(move?.officialLink?.href, 'https://info-kierowca.pl/');
        });

        it('reacts to a WORD theory result the learner entered as failed', () => {
            const [move] = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            examType: 'THEORY',
                            status: 'FAILED',
                            scheduledAt: new Date('2026-08-10T09:00:00Z'),
                        }),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(move?.title, 'Kolejne podejście do egzaminu w WORD');
            assert.equal(move?.officialLink?.href, 'https://info-kierowca.pl/');
        });

        it('says nothing about a WORD practical until the school enters its result', () => {
            const moves = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        exam({
                            status: 'SCHEDULED',
                            scheduledAt: new Date('2026-08-10T09:00:00Z'),
                        }),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });

            assert.equal(
                moves.some((move) => move.key.startsWith('exam-retry:')),
                false,
            );
        });

        it('forgets a failure once a later attempt is scheduled or passed', () => {
            const failed = exam({
                uuid: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
                status: 'FAILED',
                scheduledAt: new Date('2026-08-01T09:00:00Z'),
            });

            const passed = getDriverZoneMoves({
                readiness: null,
                course: course({
                    exams: [
                        failed,
                        exam({
                            status: 'PASSED',
                            scheduledAt: new Date('2026-08-12T09:00:00Z'),
                        }),
                    ],
                }),
                lessonCards: [],
                now: NOW,
            });
            const rescheduled = getDriverZoneMoves({
                readiness: null,
                course: course({ exams: [failed, exam()] }),
                lessonCards: [],
                now: NOW,
            });

            assert.deepEqual(passed, []);
            assert.deepEqual(
                rescheduled.map((move) => move.key),
                ['exam:aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'],
            );
        });
    });
});

describe('payment and signature moves', () => {
    const installments = (
        items: { dueOn: string; isOverdue: boolean }[],
        overdueAmount = 0,
    ): MyCourse['installments'] =>
        ({
            installments: items.map((item, index) => ({
                uuid: `inst-${index}`,
                amount: 500,
                dueOn: new Date(item.dueOn),
                paidAt: null,
                isPaid: false,
                isOverdue: item.isOverdue,
            })),
            overdueAmount,
        }) as unknown as MyCourse['installments'];

    const card = (uuid: string) => ({ uuid }) as unknown as MyCourseLessonCard;

    it('puts an instalment the backend flags as overdue among the overdue moves', () => {
        const moves = getDriverZoneMoves({
            readiness: readiness([document()]),
            course: course({
                installments: installments(
                    [
                        { dueOn: '2026-08-01', isOverdue: true },
                        { dueOn: '2026-07-20', isOverdue: true },
                    ],
                    1000,
                ),
            }),
            lessonCards: [],
            now: NOW,
        });

        assert.equal(moves[0]?.key, `installments-overdue:${course().uuid}`);
        assert.equal(moves[0]?.urgency, 'overdue');
        assert.ok(moves[0]?.href.endsWith('#platnosc'));
        assert.ok(moves[0]?.reason.includes('20.07.2026'));
        // Ordered, never offered on Start as a decision to answer.
        assert.equal(moves[0]?.dueLabel, undefined);
    });

    it('takes the overdue instalment from the backend flag, not from the due date', () => {
        const moves = getDriverZoneMoves({
            readiness: null,
            course: course({
                installments: installments([
                    { dueOn: '2026-07-01', isOverdue: false },
                ]),
            }),
            lessonCards: [],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });

    it('offers one signing move for the cards the backend says await the learner', () => {
        const moves = getDriverZoneMoves({
            readiness: null,
            course: course(),
            lessonCards: [card('a'), card('b')],
            now: NOW,
        });

        assert.equal(moves.length, 1);
        assert.equal(moves[0]?.title, 'Podpisz kartę jazdy');
        assert.ok(moves[0]?.reason.endsWith(': 2.'));
        assert.ok(moves[0]?.href.endsWith('#karty-do-podpisu'));
    });

    it('gives a closed course no payment or signing move', () => {
        const moves = getDriverZoneMoves({
            readiness: null,
            course: course({
                status: 'INACTIVE',
                installments: installments([
                    { dueOn: '2026-08-01', isOverdue: true },
                ]),
            }),
            lessonCards: [card('a')],
            now: NOW,
        });

        assert.deepEqual(moves, []);
    });
});
