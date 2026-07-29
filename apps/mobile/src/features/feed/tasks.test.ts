import { type MyCourse } from '@/features/courses/api';

import { buildFeedTasks, primaryCourse } from './tasks';

const course = (overrides: Partial<MyCourse> = {}): MyCourse =>
    ({
        uuid: 'course-1',
        category: 'B',
        status: 'ACTIVE',
        school: { name: 'OSK Start', city: 'Warszawa' },
        instructor: { name: 'Marek Zając', assigned: true },
        nextLessonAt: null,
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

const ids = (tasks: { id: string }[]) => tasks.map((task) => task.id);

describe('buildFeedTasks', () => {
    it('says nothing when there is no course to talk about', () => {
        expect(buildFeedTasks({ course: null, theory: null })).toEqual([]);
    });

    it('puts the confirmed lesson first, with the time and the place', () => {
        const tasks = buildFeedTasks({
            course: course({ nextLesson: lesson() }),
            theory: null,
        });

        expect(tasks[0]?.id).toBe('next-lesson');
        expect(tasks[0]?.tone).toBe('primary');
        expect(tasks[0]?.title).toContain('24.07.2026, 15:30-17:00');
        expect(tasks[0]?.meta).toContain('ul. Puławska 12');
    });

    it('treats a proposal as its own task, not as a lesson', () => {
        // A proposal expires by itself, so telling the learner "your next
        // lesson is Thursday" would be a promise nobody made.
        const tasks = buildFeedTasks({
            course: course({ nextLesson: lesson({ status: 'proposed' }) }),
            theory: null,
        });

        expect(ids(tasks)).toContain('lesson-proposal');
        expect(ids(tasks)).not.toContain('next-lesson');
        expect(tasks[0]?.id).toBe('lesson-proposal');
    });

    it('ranks the expiring proposal above money and theory', () => {
        const tasks = buildFeedTasks({
            course: course({
                nextLesson: lesson({ status: 'proposed' }),
                payment: null,
                progress: {
                    theory: { done: 10, required: 30 },
                    practice: { done: 0, required: 30 },
                },
            }),
            theory: null,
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
                buildFeedTasks({
                    course: course({
                        payment: { status: 'FAILED', amount: 1 },
                    }),
                    theory: null,
                }),
            ),
        ).toContain('payment-failed');
        expect(
            ids(
                buildFeedTasks({
                    course: course({ payment: null }),
                    theory: null,
                }),
            ),
        ).toContain('payment-missing');
        expect(
            ids(buildFeedTasks({ course: course(), theory: null })),
        ).not.toContain('payment-missing');
    });

    it('flags a course nobody teaches yet', () => {
        const tasks = buildFeedTasks({
            course: course({ instructor: { name: '', assigned: false } }),
            theory: null,
        });

        expect(ids(tasks)).toContain('instructor-missing');
    });

    it('shows finished theory quietly instead of hiding it', () => {
        const tasks = buildFeedTasks({ course: course(), theory: null });
        const theory = tasks.find((task) => task.id === 'theory-done');

        expect(theory?.settled).toBe(true);
        expect(theory?.actions).toEqual([]);
    });

    it('enriches open theory with the test accuracy when it is known', () => {
        const tasks = buildFeedTasks({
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

    it('stays silent about theory the course does not require', () => {
        const tasks = buildFeedTasks({
            course: course({
                progress: {
                    theory: { done: 0, required: 0 },
                    practice: { done: 0, required: 30 },
                },
            }),
            theory: null,
        });

        expect(ids(tasks).some((id) => id.startsWith('theory'))).toBe(false);
    });
});

describe('primaryCourse', () => {
    it('prefers the active course whose lesson comes first', () => {
        const chosen = primaryCourse([
            course({ uuid: 'later', nextLessonAt: '2026-08-01T10:00:00Z' }),
            course({ uuid: 'sooner', nextLessonAt: '2026-07-30T10:00:00Z' }),
        ]);

        expect(chosen?.uuid).toBe('sooner');
    });

    it('falls back to an active course with no lesson booked', () => {
        const chosen = primaryCourse([
            course({ uuid: 'inactive', status: 'INACTIVE' }),
            course({ uuid: 'active' }),
        ]);

        expect(chosen?.uuid).toBe('active');
    });

    it('returns null for a learner with no courses at all', () => {
        expect(primaryCourse([])).toBeNull();
    });
});
