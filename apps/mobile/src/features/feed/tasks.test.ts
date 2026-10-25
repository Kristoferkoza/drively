import { type MyCourse } from '@/features/courses/api';
import {
    type CourseDocument,
    type CourseReadiness,
} from '@/features/courses/readiness';

import {
    buildFeedTasks,
    pickCurrentCourse,
    showsCourseFeed,
    type FeedInput,
} from './tasks';

const course = (overrides: Partial<MyCourse> = {}): MyCourse =>
    ({
        uuid: 'course-1',
        category: 'B',
        status: 'ACTIVE',
        startedAt: '2026-06-27',
        school: { name: 'OSK Start', city: 'Warszawa' },
        instructor: { name: 'Marek Zając', assigned: true },
        nextLessonAwaitingSchoolConfirmation: false,
        nextLesson: null,
        payment: { status: 'SUCCEEDED', amount: 300000 },
        progress: {
            theory: { done: 30, required: 30 },
            practice: { done: 17, required: 30 },
        },
        ...overrides,
    }) as MyCourse;

const lesson = (overrides: Record<string, unknown> = {}) =>
    ({
        uuid: 'lesson-1',
        status: 'scheduled',
        date: '2026-07-24',
        startTime: '15:30:00',
        endTime: '17:00:00',
        instructorName: 'Marek Zając',
        startLocation: 'ul. Puławska 12',
        canReschedule: true,
        ...overrides,
    }) as MyCourse['nextLesson'];

const document = (overrides: Partial<CourseDocument> = {}): CourseDocument => ({
    uuid: 'document-1',
    type: 'PKK',
    typeLabel: 'PKK',
    typeDescription: '',
    state: 'MISSING',
    required: true,
    documentNumber: '',
    note: '',
    verifiedAt: null,
    ...overrides,
});

const readiness = (documents: CourseDocument[]): CourseReadiness => ({
    status: 'IN_PROGRESS',
    badgeLabel: 'W trakcie',
    theoryExamReady: false,
    practicalExamReady: false,
    pkkNumber: '',
    items: [],
    documents,
});

const runningExam = {
    sessionId: '7c1f0d9e-0000-4000-8000-000000000001',
    currentIndex: 4,
    totalQuestions: 32,
    remainingSeconds: 1084,
};

// Every case names only the inputs it is about; the rest default to absent.
const build = (input: Partial<FeedInput> = {}) =>
    buildFeedTasks({ course: null, theory: null, readiness: null, ...input });

const ids = (tasks: { id: string }[]) => tasks.map((task) => task.id);

describe('buildFeedTasks', () => {
    it('says nothing when there is no course to talk about', () => {
        expect(build()).toEqual([]);
    });

    it('puts the confirmed lesson first, with the time and the place', () => {
        const tasks = build({
            course: course({ nextLesson: lesson() }),
        });

        expect(tasks[0]?.id).toBe('next-lesson');
        expect(tasks[0]?.tone).toBe('primary');
        expect(tasks[0]?.title).toContain('24.07.2026, 15:30-17:00');
        expect(tasks[0]?.meta).toContain('ul. Puławska 12');
    });

    it('says a confirmed lesson that already ended waits for its entry', () => {
        // The backend flags it; the app no longer calls a past lesson "next".
        const tasks = build({
            course: course({
                nextLesson: lesson(),
                nextLessonAwaitingSchoolConfirmation: true,
            }),
        });

        expect(ids(tasks)).toContain('lesson-awaiting-entry');
        expect(ids(tasks)).not.toContain('next-lesson');
        expect(tasks[0]?.title).toBe('Czeka na wpis: 24.07.2026, 15:30-17:00');
        expect(tasks[0]?.meta).toContain('Odbyta jazda doliczy się');
    });

    it('treats a proposal as its own task, not as a lesson', () => {
        // A proposal expires by itself, so telling the learner "your next
        // lesson is Thursday" would be a promise nobody made.
        const tasks = build({
            course: course({ nextLesson: lesson({ status: 'proposed' }) }),
        });

        expect(ids(tasks)).toContain('lesson-proposal');
        expect(ids(tasks)).not.toContain('next-lesson');
        expect(tasks[0]?.id).toBe('lesson-proposal');
    });

    it('ranks the expiring proposal above money and theory', () => {
        const tasks = build({
            course: course({
                nextLesson: lesson({ status: 'proposed' }),
                payment: null,
                progress: {
                    theory: { done: 10, required: 30 },
                    practice: { done: 0, required: 30 },
                },
            }),
        });

        expect(ids(tasks)).toEqual([
            'lesson-proposal',
            'payment-missing',
            'theory-open',
        ]);
    });

    it('separates a failed payment from an unpaid course', () => {
        // The learner who tried and failed believes the money went through;
        // that is a different sentence from "please pay".
        expect(
            ids(
                build({
                    course: course({
                        payment: { status: 'FAILED', amount: 1 },
                    }),
                }),
            ),
        ).toContain('payment-failed');
        expect(ids(build({ course: course({ payment: null }) }))).toContain(
            'payment-missing',
        );
        expect(ids(build({ course: course() }))).not.toContain(
            'payment-missing',
        );
    });

    it('asks for an overdue instalment by the backend flag, oldest date first', () => {
        const installments = {
            installments: [
                { dueOn: '2026-09-15', isOverdue: true },
                { dueOn: '2026-08-15', isOverdue: true },
                // Past due by the date alone, but the school recorded it as paid.
                { dueOn: '2026-07-15', isOverdue: false },
            ],
            overdueAmount: 800,
        };
        const tasks = build({
            course: course({
                payment: { status: 'FAILED', amount: 1 },
                installments,
            }),
        });

        expect(ids(tasks)).toEqual([
            'payment-failed',
            'installment-overdue',
            'theory-done',
        ]);
        expect(tasks[1]).toMatchObject({
            title: 'Opłać zaległą ratę',
            meta: 'Termin minął 15.08.2026. Do zapłaty szkole: 800 zł.',
            action: { href: '/kurs/course-1' },
        });
        // The instalment already says the course waits for money, and how much.
        expect(
            ids(build({ course: course({ payment: null, installments }) })),
        ).toEqual(['installment-overdue', 'theory-done']);
        expect(
            ids(
                build({
                    course: course({
                        installments: {
                            installments: [
                                { dueOn: '2026-07-15', isOverdue: false },
                            ],
                            overdueAmount: 0,
                        },
                    }),
                }),
            ),
        ).not.toContain('installment-overdue');
    });

    it('flags a course nobody teaches yet', () => {
        const tasks = build({
            course: course({ instructor: { name: '', assigned: false } }),
        });

        expect(ids(tasks)).toContain('instructor-missing');
    });

    it('shows finished theory quietly instead of hiding it', () => {
        const tasks = build({ course: course() });
        const theory = tasks.find((task) => task.id === 'theory-done');

        expect(theory?.settled).toBe(true);
        expect(theory?.action).toBeUndefined();
    });

    it('enriches open theory with the test accuracy when it is known', () => {
        const tasks = build({
            course: course({
                progress: {
                    theory: { done: 12, required: 30 },
                    practice: { done: 0, required: 30 },
                },
            }),
            theory: { accuracy: 82 } as never,
        });

        expect(tasks.find((task) => task.id === 'theory-open')?.meta).toContain(
            '82%',
        );
    });

    it('leads with a mock exam under way and links back to that attempt', () => {
        const tasks = build({
            course: course({ nextLesson: lesson({ status: 'proposed' }) }),
            theory: { inProgressExam: runningExam } as never,
            licenseCategory: 'B',
        });

        expect(tasks[0]?.id).toBe('exam-in-progress');
        expect(tasks[0]?.title).toBe(
            'Wznów egzamin (pytanie 5 z 32, zostało 18:04)',
        );
        expect(tasks[0]?.action?.href).toBe(
            '/teoria/egzamin?licenseCategory=B&podejscie=7c1f0d9e-0000-4000-8000-000000000001',
        );
    });

    it('offers the resume to a learner who has no course yet', () => {
        // Theory needs no school, so an exam started before enrolment is still theirs.
        const tasks = build({
            theory: { inProgressExam: runningExam } as never,
            licenseCategory: 'B',
        });

        expect(ids(tasks)).toEqual(['exam-in-progress']);
    });

    it('says nothing about an exam when none is under way', () => {
        const tasks = build({
            theory: { inProgressExam: null } as never,
            licenseCategory: 'B',
        });

        expect(tasks).toEqual([]);
    });

    it('stays silent about theory the course does not require', () => {
        const tasks = build({
            course: course({
                progress: {
                    theory: { done: 0, required: 0 },
                    practice: { done: 0, required: 30 },
                },
            }),
        });

        expect(ids(tasks).some((id) => id.startsWith('theory'))).toBe(false);
    });

    it('names the single outstanding document and quotes the reason', () => {
        // With one document the title already says which; the line below is the
        // only place the school's "fix this" can go.
        const tasks = build({
            course: course(),
            readiness: readiness([
                document({
                    typeLabel: 'Orzeczenie lekarskie',
                    state: 'NEEDS_CORRECTION',
                    note: 'Skan jest nieczytelny.',
                }),
            ]),
        });
        const documents = tasks.find(
            (task) => task.id === 'documents-outstanding',
        );

        expect(documents?.title).toContain('Orzeczenie lekarskie');
        expect(documents?.meta).toBe('Skan jest nieczytelny.');
        expect(documents?.action?.href).toBe('/kurs/course-1/formalnosci');
    });

    it('counts several documents in the Polish form the number takes', () => {
        const tasks = build({
            course: course(),
            readiness: readiness([
                document({ typeLabel: 'PKK', state: 'MISSING' }),
                document({
                    typeLabel: 'Orzeczenie',
                    state: 'NEEDS_CORRECTION',
                }),
            ]),
        });
        const documents = tasks.find(
            (task) => task.id === 'documents-outstanding',
        );

        expect(documents?.title).toBe('Do dostarczenia: 2 dokumenty');
        expect(documents?.meta).toBe('PKK · Orzeczenie');
    });

    it('phrases the count without a verb, which Polish would also inflect', () => {
        const five = build({
            course: course(),
            readiness: readiness(
                Array.from({ length: 5 }, (_, index) =>
                    document({ uuid: `document-${index}` }),
                ),
            ),
        }).find((task) => task.id === 'documents-outstanding');

        expect(five?.title).toBe('Do dostarczenia: 5 dokumentów');
    });

    it('leaves out what the school is already looking at', () => {
        // PENDING and ACCEPTED are the school's move; listing them as tasks
        // would read like homework the learner has already handed in.
        const tasks = build({
            course: course(),
            readiness: readiness([
                document({ state: 'DELIVERED' }),
                document({ state: 'ACCEPTED' }),
            ]),
        });

        expect(ids(tasks)).not.toContain('documents-outstanding');
        expect(ids(tasks)).toContain('documents-settled');
    });

    it('says nothing about paperwork the course does not require', () => {
        const tasks = build({
            course: course(),
            readiness: readiness([
                document({ state: 'MISSING', required: false }),
            ]),
        });

        expect(ids(tasks).some((id) => id.startsWith('documents'))).toBe(false);
    });

    it('ranks paperwork under money and above the waiting-on-school entries', () => {
        const tasks = build({
            course: course({
                payment: null,
                instructor: { name: '', assigned: false },
            }),
            readiness: readiness([document({ state: 'MISSING' })]),
        });

        expect(ids(tasks)).toEqual([
            'payment-missing',
            'documents-outstanding',
            'instructor-missing',
            'theory-done',
        ]);
    });
});

// The same six situations are checked in the web panel
// (apps/web/tests/strefa-kierowcy/panel/current-course.test.ts), with the same
// data and the same expected course: one rule, two apps.
describe('pickCurrentCourse', () => {
    it('takes the only course the learner has', () => {
        const chosen = pickCurrentCourse([
            course({ uuid: 'only', startedAt: '2026-06-27' }),
        ]);

        expect(chosen?.uuid).toBe('only');
    });

    it('ignores a suspended and a finished course while one is active', () => {
        const chosen = pickCurrentCourse([
            course({
                uuid: 'suspended',
                status: 'SUSPENDED',
                startedAt: '2025-01-10',
            }),
            course({
                uuid: 'finished',
                status: 'INACTIVE',
                startedAt: '2024-03-01',
            }),
            course({ uuid: 'active', startedAt: '2026-06-27' }),
        ]);

        expect(chosen?.uuid).toBe('active');
    });

    it('falls back to the earliest course when none is active', () => {
        const chosen = pickCurrentCourse([
            course({
                uuid: 'later',
                status: 'SUSPENDED',
                startedAt: '2026-01-10',
            }),
            course({
                uuid: 'earlier',
                status: 'INACTIVE',
                startedAt: '2025-03-01',
            }),
        ]);

        expect(chosen?.uuid).toBe('earlier');
    });

    it('has nothing to show for a learner without courses', () => {
        expect(pickCurrentCourse([])).toBeNull();
    });

    it('takes the earlier start when two courses are active', () => {
        const chosen = pickCurrentCourse([
            course({ uuid: 'newer', startedAt: '2026-08-12' }),
            course({ uuid: 'older', startedAt: '2026-06-27' }),
        ]);

        expect(chosen?.uuid).toBe('older');
    });

    it('breaks a same-day tie by uuid, not by the order the API sent', () => {
        const chosen = pickCurrentCourse([
            course({ uuid: 'b-course', startedAt: '2026-06-27' }),
            course({ uuid: 'a-course', startedAt: '2026-06-27' }),
        ]);

        expect(chosen?.uuid).toBe('a-course');
    });
});

describe('showsCourseFeed', () => {
    it('shows the feed for a plain learner with no course yet', () => {
        expect(showsCourseFeed({ isStaff: false, hasCourse: false })).toBe(
            true,
        );
    });

    it('hides the feed for staff with no course of their own', () => {
        expect(showsCourseFeed({ isStaff: true, hasCourse: false })).toBe(
            false,
        );
    });

    it('shows the feed for staff who are also enrolled', () => {
        expect(showsCourseFeed({ isStaff: true, hasCourse: true })).toBe(true);
    });
});
