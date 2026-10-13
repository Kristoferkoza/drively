import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolDashboardData } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/dashboard';
import { getAreaHighlight } from '@/app/(dashboard)/szkoly/[slug]/shared/lib/school-area-highlights';

const buildDashboard = (
    overrides: Partial<SchoolDashboardData> = {},
): SchoolDashboardData =>
    ({
        pendingLessons: [],
        pendingLessonsCount: 0,
        myPendingLessons: [],
        pendingInstructorProposals: [],
        pendingInstructorProposalsCount: 0,
        studentsWaitingForInstructor: [],
        studentsWaitingForInstructorCount: 0,
        studentsWithoutFirstLesson: [],
        studentsWithoutFirstLessonCount: 0,
        finances: Array.from({ length: 12 }, (_, index) => ({
            month: `m${index + 1}`,
            fullMonth: `Miesiąc ${index + 1}`,
            revenue: 0,
        })),
        ...overrides,
    }) as unknown as SchoolDashboardData;

const waitingStudent = (index: number) => ({
    uuid: `waiting-${index}`,
    fullName: `Kursant ${index}`,
    waitingDays: index,
});

describe('getAreaHighlight - operations', () => {
    it('has nothing to show when nothing is pending', () => {
        assert.equal(getAreaHighlight('operations', buildDashboard()), null);
    });

    it('previews four items and counts the rest from the KPI, not the capped preview', () => {
        const highlight = getAreaHighlight(
            'operations',
            buildDashboard({
                // The backend caps the preview at six; the count is the truth.
                studentsWaitingForInstructor: Array.from(
                    { length: 6 },
                    (_, index) => waitingStudent(index),
                ) as unknown as SchoolDashboardData['studentsWaitingForInstructor'],
                studentsWaitingForInstructorCount: 50,
            }),
        );

        assert.equal(highlight?.kind, 'tasks');
        assert.equal(highlight.tasks.length, 4);
        assert.equal(highlight.moreCount, 46);
    });

    it('puts expiring proposals above waiting students', () => {
        const highlight = getAreaHighlight(
            'operations',
            buildDashboard({
                pendingInstructorProposals: [
                    {
                        uuid: 'p1',
                        studentName: 'Anna Nowak',
                        proposedInstructorName: 'Jan Kowalski',
                        daysUntilExpires: 1,
                    },
                ] as unknown as SchoolDashboardData['pendingInstructorProposals'],
                pendingInstructorProposalsCount: 1,
                studentsWaitingForInstructor: [
                    waitingStudent(3),
                ] as unknown as SchoolDashboardData['studentsWaitingForInstructor'],
                studentsWaitingForInstructorCount: 1,
            }),
        );

        assert.equal(highlight?.kind, 'tasks');
        assert.equal(highlight.tasks[0]?.title, 'Anna Nowak');
        assert.match(highlight.tasks[0]?.detail ?? '', /wygasa za 1 dzień/);
        // The new instructor is named after a colon, not declined after "na".
        assert.match(
            highlight.tasks[0]?.detail ?? '',
            /nowy instruktor: Jan Kowalski/,
        );
        assert.doesNotMatch(
            highlight.tasks[0]?.detail ?? '',
            /na Jan Kowalski/,
        );
        assert.match(highlight.tasks[1]?.detail ?? '', /Czeka 3 dni/);
    });
});

describe('getAreaHighlight - finances', () => {
    it('stays narrow for a school with no revenue yet', () => {
        assert.equal(getAreaHighlight('finances', buildDashboard()), null);
    });

    it('charts the whole year once there is a shape to read', () => {
        const highlight = getAreaHighlight(
            'finances',
            buildDashboard({
                finances: Array.from({ length: 12 }, (_, index) => ({
                    month: `m${index + 1}`,
                    fullMonth: `Miesiąc ${index + 1}`,
                    revenue: index * 100,
                })),
            }),
        );

        assert.equal(highlight?.kind, 'trend');
        assert.equal(highlight.points.length, 12);
        assert.equal(highlight.points[11]?.value, 1100);
    });
});

describe('getAreaHighlight - every other module', () => {
    it('keeps the plain tile, so a hidden module leaves no wide gap', () => {
        for (const key of [
            'students',
            'staff',
            'vehicles',
            'analytics',
        ] as const) {
            assert.equal(getAreaHighlight(key, buildDashboard()), null);
        }
    });
});
