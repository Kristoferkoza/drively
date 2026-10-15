import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { SchoolDashboardData } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/dashboard';
import {
    getAreaMetrics,
    getCurrentMonthRevenue,
    needsAttention,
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
        upcomingLessons: new Array(4).fill({}),
        upcomingLessonsCount: 11,
        tomorrowLessons: new Array(6).fill({}),
        tomorrowLessonsCount: 8,
        todayLessonsCount: 9,
        myTodayLessons: new Array(6).fill({}),
        pendingLessons: new Array(6).fill({}),
        pendingLessonsCount: 7,
        myPendingLessons: [],
        myStudents: [],
        studentsWaitingForInstructor: new Array(6).fill({}),
        studentsWaitingForInstructorCount: 50,
        studentsWithoutFirstLesson: new Array(6).fill({}),
        studentsWithoutFirstLessonCount: 23,
        pendingInstructorProposals: new Array(6).fill({}),
        pendingInstructorProposalsCount: 10,
        overdueMessagesCount: 2,
        overdueDocumentationCount: 0,
        operationsInboxCount: null,
        operationsInboxOverdueCount: null,
        announcements: { totalCount: 4, pinnedCount: 1 },
        students: {
            activeStudents: 120,
            newStudentsThisMonth: 9,
            unassignedActiveStudents: 50,
        },
        staff: { presentCount: 0, absentCount: 0, pendingCount: 0 },
        vehicles: {
            availableCount: 0,
            inServiceCount: 0,
            allCount: 0,
            documentsDueCount: 0,
        },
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
        // 50 waiting + 23 without-first-lesson + 10 proposals + 7 to settle
        assert.equal(valueOf(operations, 'Do zrobienia'), 90);
        assert.equal(valueOf(operations, 'Do potwierdzenia'), 7);
    });

    it('lesson tiles state the whole set, not the six or four previewed', () => {
        const lessons = getAreaMetrics(
            'lessons',
            dashboard,
            withFinancesAccess,
        );

        assert.equal(valueOf(lessons, 'Nadchodzące'), 11);
        assert.equal(valueOf(lessons, 'Jutro'), 8);
        assert.equal(valueOf(lessons, 'Dzisiaj'), 9);
    });

    it('"Zapisy w tym miesiącu" shows new students this month, not the offer count', () => {
        const finances = getAreaMetrics(
            'finances',
            dashboard,
            withFinancesAccess,
        );
        assert.equal(valueOf(finances, 'Zapisy w tym miesiącu'), 9);
        assert.equal(valueOf(finances, 'Oferty'), 7);
    });
});

describe('getAreaMetrics: overdue work asks for attention', () => {
    it('messages past their target put the messages tile in the attention band', () => {
        const messages = getAreaMetrics(
            'messages',
            buildDashboard(),
            withFinancesAccess,
        );

        assert.equal(valueOf(messages, 'Po terminie'), 2);
        assert.equal(needsAttention(messages), true);
    });

    it('documentation past its target is named on the lessons tile', () => {
        const dashboard = {
            ...buildDashboard(),
            overdueDocumentationCount: 3,
        };
        const lessons = getAreaMetrics(
            'lessons',
            dashboard,
            withFinancesAccess,
        );

        assert.equal(valueOf(lessons, 'Dokumentacja po terminie'), 3);
        assert.equal(needsAttention(lessons), true);
    });

    it('a zero leaves the tile out of the attention band', () => {
        const lessons = getAreaMetrics(
            'lessons',
            buildDashboard(),
            withFinancesAccess,
        );

        assert.equal(needsAttention(lessons), false);
    });

    it('cars whose papers need a look put the vehicles tile in the attention band', () => {
        const base = buildDashboard();
        const vehicles = getAreaMetrics(
            'vehicles',
            {
                ...base,
                vehicles: { ...base.vehicles, documentsDueCount: 2 },
            },
            withFinancesAccess,
        );

        assert.equal(valueOf(vehicles, 'Terminy do sprawdzenia'), 2);
        assert.equal(needsAttention(vehicles), true);
        assert.equal(
            needsAttention(
                getAreaMetrics('vehicles', base, withFinancesAccess),
            ),
            false,
        );
    });
});

describe('getAreaMetrics: the operations tile previews the case inbox', () => {
    it('states the inbox total and its overdue count', () => {
        const operations = getAreaMetrics(
            'operations',
            {
                ...buildDashboard(),
                operationsInboxCount: 12,
                operationsInboxOverdueCount: 4,
            },
            withFinancesAccess,
        );

        assert.equal(valueOf(operations, 'W skrzynce'), 12);
        assert.equal(valueOf(operations, 'Po terminie'), 4);
        assert.equal(valueOf(operations, 'Do zrobienia'), undefined);
        assert.equal(needsAttention(operations), true);
    });

    it('keeps the queue sum and shows no overdue count without inbox access', () => {
        const operations = getAreaMetrics(
            'operations',
            buildDashboard(),
            withFinancesAccess,
        );

        assert.equal(valueOf(operations, 'Do zrobienia'), 90);
        assert.equal(valueOf(operations, 'W skrzynce'), undefined);
        assert.equal(valueOf(operations, 'Po terminie'), undefined);
    });
});

describe('getAreaMetrics: every amount names its period', () => {
    it('the finances tile labels revenue and sign-ups as this month', () => {
        const labels = getAreaMetrics(
            'finances',
            buildDashboard(),
            withFinancesAccess,
        ).map((metric) => metric.label);
        assert.ok(labels.includes('Wpływy w tym miesiącu'));
        assert.ok(labels.includes('Zapisy w tym miesiącu'));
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
        // metric only has to prove it is there and reads as money.
        assert.match(String(valueOf(finances, 'Wpływy w tym miesiącu')), /zł/);
    });

    it('leaves the revenue out, neither a zero nor a refusal, for a viewer without it', () => {
        const finances = getAreaMetrics(
            'finances',
            dashboard,
            withoutFinancesAccess,
        );
        assert.equal(valueOf(finances, 'Wpływy w tym miesiącu'), undefined);
        assert.deepEqual(
            finances.map((metric) => metric.label),
            ['Oferty', 'Zapisy w tym miesiącu'],
        );
    });
});

describe('getAreaMetrics: waiting reviews are a neutral count', () => {
    const dashboard = {
        ...buildDashboard(),
        reviews: { averageRating: 4.5, publicCount: 12, pendingCount: 3 },
    } as unknown as SchoolDashboardData;

    it('names waiting reviews "Oczekujące" without a warning for a reviews manager', () => {
        const quality = getAreaMetrics('quality', dashboard, {
            canViewReviews: true,
            canManageReviews: true,
        } as unknown as WorkPermissions);
        const pending = quality.find((metric) => metric.label === 'Oczekujące');

        assert.equal(pending?.value, 3);
        assert.equal(pending?.variant, undefined);
        assert.equal(valueOf(quality, 'Do obsługi'), undefined);
        assert.equal(needsAttention(quality), false);
    });

    it('keeps the count but not the warning for an instructor who only views reviews', () => {
        const quality = getAreaMetrics('quality', dashboard, {
            canViewReviews: true,
            canManageReviews: false,
        } as unknown as WorkPermissions);

        assert.equal(valueOf(quality, 'Do obsługi'), undefined);
        assert.equal(valueOf(quality, 'Oczekujące'), 3);
        assert.equal(needsAttention(quality), false);
    });
});
