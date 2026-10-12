import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getDefaultLessonScheduleValues } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-schedule-defaults';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

const schoolSlug = '00000000-0000-4000-8000-000000000001';
const instructorUuid = '00000000-0000-4000-8000-000000000101';
const categoryAStudentUuid = '00000000-0000-4000-8000-000000000201';
const categoryBStudentUuid = '00000000-0000-4000-8000-000000000202';
const categoryABalanceUuid = '00000000-0000-4000-8000-000000000301';

const getOptions = (
    overrides: Partial<LessonSchedulingOptions> = {},
): LessonSchedulingOptions => {
    const options: LessonSchedulingOptions = {
        students: [
            {
                uuid: categoryAStudentUuid,
                name: 'Anna A',
                email: 'anna@example.com',
                category: 'A' as const,
                startedAt: new Date('2026-01-10'),
                overdueInstallmentAmount: 0,
                accountActivated: true,
            },
            {
                uuid: categoryBStudentUuid,
                name: 'Bartek B',
                email: 'bartek@example.com',
                category: 'B' as const,
                startedAt: new Date('2026-02-14'),
                overdueInstallmentAmount: 0,
                accountActivated: true,
            },
        ],
        drivingHourBalances: [
            {
                uuid: categoryABalanceUuid,
                serviceName: 'Jazdy doszkalające kat. A',
                category: 'A' as const,
                purchasedUnits: 2,
                usedUnits: 0,
                scheduledUnits: 0,
                availableUnits: 2,
                unitLabel: 'godz.',
                studentName: 'Anna A',
                studentEmail: 'anna@example.com',
            },
        ],
        instructors: [
            {
                uuid: instructorUuid,
                name: 'Instruktor B',
                email: 'instruktor@example.com',
                categories: ['B' as const],
            },
        ],
        vehicles: [
            {
                uuid: '00000000-0000-4000-8000-000000000401',
                name: 'Toyota Yaris',
                category: 'B' as const,
                inspectionValidUntil: null,
                inspectionExpired: false,
                insuranceValidUntil: null,
                insuranceExpired: false,
            },
            {
                uuid: '00000000-0000-4000-8000-000000000402',
                name: 'Yamaha MT-07',
                category: 'A' as const,
                inspectionValidUntil: null,
                inspectionExpired: false,
                insuranceValidUntil: null,
                insuranceExpired: false,
            },
        ],
    };

    return { ...options, ...overrides };
};

describe('getDefaultLessonScheduleValues', () => {
    it('picks no learner, instructor or vehicle when nothing opened the dialog with them', () => {
        const values = getDefaultLessonScheduleValues(schoolSlug, getOptions());

        assert.equal(values.lessonSourceKey, '');
        assert.equal(values.instructorUuid, '');
        assert.equal(values.vehicleUuid, '');
    });

    it('keeps the calendar instructor without choosing a learner for them', () => {
        const values = getDefaultLessonScheduleValues(
            schoolSlug,
            getOptions(),
            undefined,
            { instructorUuid },
        );

        assert.equal(values.lessonSourceKey, '');
        assert.equal(values.instructorUuid, instructorUuid);
        assert.equal(values.vehicleUuid, '');
    });

    it('takes the course of the learner card with its assigned instructor', () => {
        const values = getDefaultLessonScheduleValues(
            schoolSlug,
            getOptions(),
            undefined,
            {
                lessonSourceKey: `course:${categoryBStudentUuid}`,
                instructorUuid,
            },
        );

        assert.equal(values.lessonSourceKey, `course:${categoryBStudentUuid}`);
        assert.equal(values.category, 'B');
        assert.equal(values.instructorUuid, instructorUuid);
        assert.equal(values.vehicleUuid, '');
    });

    it('drops an assigned instructor who does not teach the course category', () => {
        const values = getDefaultLessonScheduleValues(
            schoolSlug,
            getOptions(),
            undefined,
            {
                lessonSourceKey: `course:${categoryAStudentUuid}`,
                instructorUuid,
            },
        );

        assert.equal(values.category, 'A');
        assert.equal(values.instructorUuid, '');
    });
});
