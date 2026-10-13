import { formatIsoDate } from '@/lib/formatters/date';
import { formatMoney } from '@/lib/formatters/money';
import { EMPTY_RATING_LABEL, formatRating } from '@/lib/formatters/number';
import type { WorkPermissions } from '@/lib/work-permissions/schemas';
import { hasPermission } from '@/lib/work-permissions/utils';

import type { SchoolDashboardData } from '../../lib/schemas/dashboard';
import type { SchoolAreaMetric } from '../components/SchoolAreaCard';
import type { SchoolAreaDefinition } from './school-area-navigation';

// `finances.*.revenue` is a real 0 for a school with no income and a fabricated 0
// for a viewer without `canViewFinances`. Reading the same permission the backend
// gated on is how the tile tells them apart without a parallel flag.
const NO_FINANCES_ACCESS_LABEL = 'Brak dostępu';

// `import type` is erased at compile time, so pulling the metric type from a
// component file does not import React runtime, this module stays testable
// under node:test.

// The finances array is the current year in month order, so the tile wants the
// current month, not `finances[0]`. The month is resolved in the school's
// timezone, so a server elsewhere still lands on the right entry.
export const getCurrentMonthRevenue = (
    finances: SchoolDashboardData['finances'],
    now: Date = new Date(),
): number => {
    const monthNumber = Number(formatIsoDate(now).slice(5, 7));
    return finances[monthNumber - 1]?.revenue ?? 0;
};

// KPIs are the true size of a population, never the length of a preview list the
// backend capped at six. Exported because the tile also previews these items,
// and two copies of this sum would drift.
export const getOperationCount = (dashboard: SchoolDashboardData): number =>
    dashboard.studentsWaitingForInstructorCount +
    dashboard.studentsWithoutFirstLessonCount +
    dashboard.pendingInstructorProposalsCount +
    dashboard.pendingLessonsCount;

// A module asks for attention when one of its own numbers says so: a warning or
// danger metric above zero. Nothing here is hardcoded per module, so a new
// module joins the top band the day its metric starts warning.
export const needsAttention = (metrics: SchoolAreaMetric[]) =>
    metrics.some(
        (metric) =>
            (metric.variant === 'warning' ||
                metric.variant === 'destructive') &&
            Number(String(metric.value).replace(/\s/g, '')) > 0,
    );

// The tile states what "Skrzynka" holds; without access to it, the queue sum
// stays, since a 0 would claim an empty inbox the reader cannot see.
const getOperationsHeadline = (
    dashboard: SchoolDashboardData,
    operationCount: number,
): SchoolAreaMetric[] => {
    const total = dashboard.operationsInboxCount;
    const overdue = dashboard.operationsInboxOverdueCount;
    if (total === null || overdue === null) {
        return [
            {
                label: 'Do zrobienia',
                value: operationCount,
                variant: operationCount > 0 ? 'warning' : 'success',
            },
        ];
    }
    return [
        {
            label: 'W skrzynce',
            value: total,
            variant: total > 0 ? 'warning' : 'success',
        },
        {
            label: 'Po terminie',
            value: overdue,
            variant: overdue > 0 ? 'warning' : undefined,
        },
    ];
};

export const getAreaMetrics = (
    areaKey: SchoolAreaDefinition['key'],
    dashboard: SchoolDashboardData,
    permissions: WorkPermissions,
): SchoolAreaMetric[] => {
    const operationCount = getOperationCount(dashboard);

    switch (areaKey) {
        case 'school':
            return [
                {
                    label: 'Ogłoszenia',
                    value: dashboard.announcements.totalCount,
                },
                {
                    label: 'Przypięte',
                    value: dashboard.announcements.pinnedCount,
                },
            ];
        case 'operations':
            return [
                ...getOperationsHeadline(dashboard, operationCount),
                {
                    label: 'Kolejka',
                    value: dashboard.studentsWaitingForInstructorCount,
                },
                {
                    label: 'Rozliczenia',
                    value: dashboard.pendingLessonsCount,
                },
            ];
        case 'lessons':
            return [
                {
                    label: 'Nadchodzące',
                    value: dashboard.upcomingLessonsCount,
                },
                { label: 'Jutro', value: dashboard.tomorrowLessonsCount },
                { label: 'Dzisiaj', value: dashboard.todayLessonsCount },
                {
                    label: 'Dokumentacja po terminie',
                    value: dashboard.overdueDocumentationCount,
                    variant:
                        dashboard.overdueDocumentationCount > 0
                            ? 'warning'
                            : undefined,
                },
            ];
        case 'students':
            return [
                { label: 'Aktywni', value: dashboard.students.activeStudents },
                {
                    label: 'Oczekuje',
                    value: dashboard.studentsWaitingForInstructorCount,
                },
                {
                    label: 'Pierwsza jazda',
                    value: dashboard.studentsWithoutFirstLessonCount,
                },
            ];
        case 'messages':
            return [
                {
                    label: 'Po terminie',
                    value: dashboard.overdueMessagesCount,
                    variant:
                        dashboard.overdueMessagesCount > 0
                            ? 'warning'
                            : undefined,
                },
            ];
        case 'staff':
            return [
                { label: 'Aktywni', value: dashboard.staff.presentCount },
                { label: 'Nieobecni', value: dashboard.staff.absentCount },
                { label: 'Oczekujący', value: dashboard.staff.pendingCount },
            ];
        case 'vehicles':
            return [
                { label: 'Dostępne', value: dashboard.vehicles.availableCount },
                { label: 'Serwis', value: dashboard.vehicles.inServiceCount },
                { label: 'Wszystkie', value: dashboard.vehicles.allCount },
            ];
        case 'finances':
            return [
                {
                    // The period is part of the label: this tile is the month, the analytics totals are not.
                    label: 'Wpływy w tym miesiącu',
                    value: hasPermission(permissions, 'canViewFinances')
                        ? formatMoney(
                              getCurrentMonthRevenue(dashboard.finances),
                          )
                        : NO_FINANCES_ACCESS_LABEL,
                },
                { label: 'Oferty', value: dashboard.pricing.activeOffersCount },
                {
                    label: 'Zapisy w tym miesiącu',
                    value: dashboard.students.newStudentsThisMonth,
                },
            ];
        case 'analytics':
            // No numbers on the tile until analytics supplies them; a metric here
            // would have to be invented, and an invented number on a reporting
            // tile is worse than none.
            return [];
        case 'quality':
            return [
                {
                    label: 'Średnia',
                    value: formatRating(dashboard.reviews.averageRating, {
                        fractionDigits: 2,
                        fallback: EMPTY_RATING_LABEL,
                    }),
                },
                { label: 'Opinie', value: dashboard.reviews.publicCount },
                // Waiting reviews are work only for whoever may act on them; a
                // reader with view access sees the count without the warning.
                hasPermission(permissions, 'canManageReviews')
                    ? {
                          label: 'Do obsługi',
                          value: dashboard.reviews.pendingCount,
                          variant:
                              dashboard.reviews.pendingCount > 0
                                  ? 'warning'
                                  : 'success',
                      }
                    : {
                          label: 'Oczekujące',
                          value: dashboard.reviews.pendingCount,
                      },
            ];
    }
};
