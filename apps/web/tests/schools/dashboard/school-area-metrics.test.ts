import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getAreaMetrics,
    getCurrentMonthRevenue,
} from '@/app/(dashboard)/szkoly/[slug]/_shared/lib/schoolAreaMetrics';
import type { SchoolDashboardData } from '@/app/(dashboard)/szkoly/[slug]/lib/dashboard-schemas';

// A 12-month finances array (Jan..Dec) whose revenue equals the month number,
// so the picked index is unambiguous.
const monthlyFinances = Array.from({ length: 12 }, (_, index) => ({
    month: `m${index + 1}`,
    fullMonth: `Miesiąc ${index + 1}`,
    revenue: index + 1,
}));

// Preview arrays are capped at 6 by the backend; the counts are the true sizes.
const buildDashboard = (): SchoolDashboardData =>
    ({
        upcomingLessons: [],
        tomorrowLessons: [],
        myTodayLessons: [],
        myPendingLessons: [],
        myStudents: [],
        studentsWaitingForInstructor: new Array(6).fill({}),
        studentsWaitingForInstructorCount: 50,
        studentsWithoutFirstLesson: new Array(6).fill({}),
        studentsWithoutFirstLessonCount: 23,
        pendingInstructorProposals: [],
        announcements: { totalCount: 4, pinnedCount: 1 },
        students: {
            activeStudents: 120,
            newStudentsThisMonth: 9,
            unassignedActiveStudents: 50,
        },
        staff: { presentCount: 0, absentCount: 0, pendingCount: 0 },
        vehicles: { availableCount: 0, inServiceCount: 0, allCount: 0 },
        finances: monthlyFinances,
        reviews: { averageRating: 0, publicCount: 0, pendingCount: 0 },
        pricing: { activeOffersCount: 7, acceptingEnrollmentsCount: 99 },
    }) as unknown as SchoolDashboardData;

const valueOf = (metrics: ReturnType<typeof getAreaMetrics>, label: string) =>
    metrics.find((metric) => metric.label === label)?.value;

describe('getCurrentMonthRevenue', () => {
    it('picks the current month, not January', () => {
        const march = new Date('2026-03-15T12:00:00Z');
        assert.equal(getCurrentMonthRevenue(monthlyFinances, march), 3);

        const december = new Date('2026-12-31T12:00:00Z');
        assert.equal(getCurrentMonthRevenue(monthlyFinances, december), 12);
    });

    it('is zero when the month has no entry', () => {
        assert.equal(
            getCurrentMonthRevenue([], new Date('2026-05-01T12:00:00Z')),
            0,
        );
    });
});

describe('getAreaMetrics — AN-02 data correctness', () => {
    const dashboard = buildDashboard();

    it('queue KPIs use the real count, not the capped preview length', () => {
        const operations = getAreaMetrics('operations', dashboard);
        assert.equal(valueOf(operations, 'Kolejka'), 50);

        const students = getAreaMetrics('students', dashboard);
        assert.equal(valueOf(students, 'Oczekuje'), 50);
        assert.equal(valueOf(students, 'Pierwsza jazda'), 23);
    });

    it('"Do zrobienia" sums the real counts', () => {
        const operations = getAreaMetrics('operations', dashboard);
        // 50 waiting + 23 without-first-lesson + 0 proposals + 0 pending
        assert.equal(valueOf(operations, 'Do zrobienia'), 73);
    });

    it('"Zapisy" shows new students this month, not the offer count', () => {
        const finances = getAreaMetrics('finances', dashboard);
        assert.equal(valueOf(finances, 'Zapisy'), 9);
        assert.equal(valueOf(finances, 'Oferty'), 7);
    });
});
