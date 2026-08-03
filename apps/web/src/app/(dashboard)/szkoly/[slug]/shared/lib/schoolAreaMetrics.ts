import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolAreaMetric } from '../components/SchoolAreaCard';
import type { SchoolAreaDefinition } from './schoolAreaNavigation';

// `import type` is erased at compile time, so pulling the metric type from a
// component file does not import React runtime — this module stays testable
// under node:test.

export const formatMoney = (amount: number) =>
    new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
        maximumFractionDigits: 0,
    }).format(amount);

// The dashboard finances array is the current year in month order (Jan..Dec),
// built server-side. "Wpływy" wants the current month, not finances[0]
// (January all year long, AN-02). The month is resolved in the school's
// timezone so a server running in another zone still lands on the right entry.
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

// KPIs are the true size of a population, never the length of a preview list
// the backend already capped at six (AN-02). Counts come from dedicated
// backend fields; only genuinely small instructor-scoped previews still use
// length.
// Everything the operations area owes an answer to. Exported because the tile
// also previews those items, and two copies of this sum would drift.
export const getOperationCount = (dashboard: SchoolDashboardData): number =>
    dashboard.studentsWaitingForInstructorCount +
    dashboard.studentsWithoutFirstLessonCount +
    dashboard.pendingInstructorProposals.length +
    dashboard.myPendingLessons.length;

export const getAreaMetrics = (
    areaKey: SchoolAreaDefinition['key'],
    dashboard: SchoolDashboardData,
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
                    value: formatMoney(
                        getCurrentMonthRevenue(dashboard.finances),
                    ),
                },
                { label: 'Oferty', value: dashboard.pricing.activeOffersCount },
                {
                    label: 'Zapisy',
                    value: dashboard.students.newStudentsThisMonth,
                },
            ];
        case 'analytics':
            // No numbers on the tile until ANA-01 supplies them; a metric here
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
