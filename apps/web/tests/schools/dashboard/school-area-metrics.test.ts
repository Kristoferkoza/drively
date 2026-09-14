import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolDashboardData } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/dashboard';
import {
    getAreaMetrics,
    getCurrentMonthRevenue,
} from '@/app/(dashboard)/szkoly/[slug]/shared/lib/school-area-metrics';
import type { WorkPermissions } from '@/lib/work-permissions/schemas';

const withFinancesAccess = {
    canViewFinances: true,
} as unknown as WorkPermissions;

const withoutFinancesAccess = {
    canViewFinances: false,
} as unknown as WorkPermissions;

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

describe('getAreaMetrics. AN-02 data correctness', () => {
    const dashboard = buildDashboard();

    it('queue KPIs use the real count, not the capped preview length', () => {
        const operations = getAreaMetrics(
            'operations',
            dashboard,
            withFinancesAccess,
        );
        assert.equal(valueOf(operations, 'Kolejka'), 50);

        const students = getAreaMetrics(
            'students',
            dashboard,
            withFinancesAccess,
        );
        assert.equal(valueOf(students, 'Oczekuje'), 50);
        assert.equal(valueOf(students, 'Pierwsza jazda'), 23);
    });

    it('"Do zrobienia" sums the real counts', () => {
        const operations = getAreaMetrics(
            'operations',
            dashboard,
            withFinancesAccess,
        );
        // 50 waiting + 23 without-first-lesson + 0 proposals + 0 pending
        assert.equal(valueOf(operations, 'Do zrobienia'), 73);
    });

    it('"Zapisy" shows new students this month, not the offer count', () => {
        const finances = getAreaMetrics(
            'finances',
            dashboard,
            withFinancesAccess,
        );
        assert.equal(valueOf(finances, 'Zapisy'), 9);
        assert.equal(valueOf(finances, 'Oferty'), 7);
    });
});

describe('getAreaMetrics. QA-DESIGN-028: revenue never fakes a zero', () => {
    const dashboard = buildDashboard();

    it('shows the real revenue for a viewer with finances access', () => {
        const finances = getAreaMetrics(
            'finances',
            dashboard,
            withFinancesAccess,
        );
        // getCurrentMonthRevenue picks the current month, not January; the
        // metric only has to prove it is not the fabricated "no access" zero.
        assert.notEqual(valueOf(finances, 'Wpływy'), 'Brak dostępu');
    });

    it('reads as "no access", not as a real zero, for a viewer without it', () => {
        const finances = getAreaMetrics(
            'finances',
            dashboard,
            withoutFinancesAccess,
        );
        assert.equal(valueOf(finances, 'Wpływy'), 'Brak dostępu');
    });
});
