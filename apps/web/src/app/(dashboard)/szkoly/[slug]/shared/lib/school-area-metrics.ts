import { formatMoney } from '@/lib/formatters/money';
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
    const monthNumber = Number(
        new Intl.DateTimeFormat('en-US', {
            timeZone: 'Europe/Warsaw',
            month: 'numeric',
        }).format(now),
    );
    return finances[monthNumber - 1]?.revenue ?? 0;
};

// KPIs are the true size of a population, never the length of a preview list the
// backend capped at six. Exported because the tile also previews these items,
// and two copies of this sum would drift.
export const getOperationCount = (dashboard: SchoolDashboardData): number =>
    dashboard.studentsWaitingForInstructorCount +
    dashboard.studentsWithoutFirstLessonCount +
    dashboard.pendingInstructorProposals.length +
    dashboard.myPendingLessons.length;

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
                {
                    label: 'Do zrobienia',
                    value: operationCount,
                    variant: operationCount > 0 ? 'warning' : 'success',
                },
                {
                    label: 'Kolejka',
                    value: dashboard.studentsWaitingForInstructorCount,
                },
                {
                    label: 'Rozliczenia',
                    value: dashboard.myPendingLessons.length,
                },
            ];
        case 'lessons':
            return [
                {
                    label: 'Nadchodzące',
                    value: dashboard.upcomingLessons.length,
                },
                { label: 'Jutro', value: dashboard.tomorrowLessons.length },
                { label: 'Dzisiaj', value: dashboard.myTodayLessons.length },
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
            return [];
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
                    label: 'Wpływy',
                    value: hasPermission(permissions, 'canViewFinances')
                        ? formatMoney(
                              getCurrentMonthRevenue(dashboard.finances),
                          )
                        : NO_FINANCES_ACCESS_LABEL,
                },
                { label: 'Oferty', value: dashboard.pricing.activeOffersCount },
                {
                    label: 'Zapisy',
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
                { label: 'Średnia', value: dashboard.reviews.averageRating },
                { label: 'Opinie', value: dashboard.reviews.publicCount },
                {
                    label: 'Do obsługi',
                    value: dashboard.reviews.pendingCount,
                    variant:
                        dashboard.reviews.pendingCount > 0
                            ? 'warning'
                            : 'success',
                },
            ];
    }
};
