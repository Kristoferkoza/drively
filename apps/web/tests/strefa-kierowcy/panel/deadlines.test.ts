import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getDriverZoneDeadlines } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/deadlines';
import type { DriverZoneReminder } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';

const NOW = new Date('2026-08-14T10:00:00Z');

const course = (overrides: Partial<MyCourse> = {}): MyCourse =>
    ({
        uuid: '22222222-2222-4222-8222-222222222222',
        nextLessonAt: null,
        exams: [],
        ...overrides,
    }) as unknown as MyCourse;

const exam = (fields: {
    uuid: string;
    examKind: 'INTERNAL' | 'STATE';
    examType: 'THEORY' | 'PRACTICAL';
    status: string;
    scheduledAt: Date | null;
}) => fields as unknown as MyCourse['exams'][number];

const reminder = (
    fields: Partial<DriverZoneReminder> & { uuid: string; dueDate: Date },
): DriverZoneReminder =>
    ({
        title: 'Wymiana opon',
        isActive: true,
        completedAt: null,
        ...fields,
    }) as DriverZoneReminder;

describe('getDriverZoneDeadlines', () => {
    it('returns nothing when there is nothing ahead', () => {
        assert.deepEqual(
            getDriverZoneDeadlines({
                course: null,
                reminders: [],
                now: NOW,
            }),
            [],
        );
    });

    it('drops dates that already passed', () => {
        const deadlines = getDriverZoneDeadlines({
            course: course({ nextLessonAt: new Date('2026-08-10T10:00:00Z') }),
            reminders: [],
            now: NOW,
        });

        assert.deepEqual(deadlines, []);
    });

    it('sorts lessons, exams and reminders into one rising axis', () => {
        const deadlines = getDriverZoneDeadlines({
            course: course({
                nextLessonAt: new Date('2026-08-20T08:00:00Z'),
                exams: [
                    exam({
                        uuid: 'e1',
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        status: 'SCHEDULED',
                        scheduledAt: new Date('2026-09-01T08:00:00Z'),
                    }),
                ],
            }),
            reminders: [
                reminder({
                    uuid: 'r1',
                    dueDate: new Date('2026-08-16T00:00:00Z'),
                }),
            ],
            now: NOW,
        });

        assert.deepEqual(
            deadlines.map((deadline) => deadline.kind),
            ['REMINDER', 'LESSON', 'STATE_EXAM'],
        );
    });

    it('gives the state exam a free cancellation two working days earlier', () => {
        const [deadline] = getDriverZoneDeadlines({
            course: course({
                exams: [
                    exam({
                        uuid: 'e2',
                        examKind: 'STATE',
                        examType: 'THEORY',
                        // Wednesday.
                        scheduledAt: new Date('2026-09-16T08:00:00Z'),
                        status: 'SCHEDULED',
                    }),
                ],
            }),
            reminders: [],
            now: NOW,
        });

        assert.equal(
            deadline?.freeCancelUntil?.toISOString().slice(0, 10),
            '2026-09-14',
        );
    });

    it('walks the cancellation window back over a weekend', () => {
        const [deadline] = getDriverZoneDeadlines({
            course: course({
                exams: [
                    exam({
                        uuid: 'e3',
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        // Tuesday: two working days back lands on Friday.
                        scheduledAt: new Date('2026-09-15T08:00:00Z'),
                        status: 'SCHEDULED',
                    }),
                ],
            }),
            reminders: [],
            now: NOW,
        });

        assert.equal(
            deadline?.freeCancelUntil?.toISOString().slice(0, 10),
            '2026-09-11',
        );
    });

    it('leaves an internal exam without a cancellation deadline', () => {
        const [deadline] = getDriverZoneDeadlines({
            course: course({
                exams: [
                    exam({
                        uuid: 'e4',
                        examKind: 'INTERNAL',
                        examType: 'PRACTICAL',
                        scheduledAt: new Date('2026-09-10T08:00:00Z'),
                        status: 'SCHEDULED',
                    }),
                ],
            }),
            reminders: [],
            now: NOW,
        });

        assert.equal(deadline?.freeCancelUntil, null);
    });

    it('ignores an exam that is no longer scheduled', () => {
        const deadlines = getDriverZoneDeadlines({
            course: course({
                exams: [
                    exam({
                        uuid: 'e5',
                        examKind: 'STATE',
                        examType: 'PRACTICAL',
                        scheduledAt: new Date('2026-09-10T08:00:00Z'),
                        status: 'PASSED',
                    }),
                ],
            }),
            reminders: [],
            now: NOW,
        });

        assert.deepEqual(deadlines, []);
    });

    it('skips reminders that are switched off or already done', () => {
        const deadlines = getDriverZoneDeadlines({
            course: null,
            reminders: [
                reminder({
                    uuid: 'r2',
                    dueDate: new Date('2026-08-20T00:00:00Z'),
                    isActive: false,
                }),
                reminder({
                    uuid: 'r3',
                    dueDate: new Date('2026-08-21T00:00:00Z'),
                    completedAt: new Date('2026-08-13T10:00:00Z'),
                }),
            ],
            now: NOW,
        });

        assert.deepEqual(deadlines, []);
    });
});
