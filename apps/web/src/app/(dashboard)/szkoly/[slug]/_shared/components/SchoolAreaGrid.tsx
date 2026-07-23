import type { BgIconColor } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolDetails } from '../../lib/schemas';
import type { SchoolAreaDefinition } from '../lib/schoolAreaNavigation';
import { getAccessibleSchoolAreas } from '../lib/schoolAreaNavigation';
import { SchoolAreaCard, type SchoolAreaMetric } from './SchoolAreaCard';

const formatMoney = (amount: number) =>
    new Intl.NumberFormat('pl-PL', {
        style: 'currency',
        currency: 'PLN',
        maximumFractionDigits: 0,
    }).format(amount);

const getAreaIconColor = (key: SchoolAreaDefinition['key']): BgIconColor => {
    switch (key) {
        case 'school':
            return 'blue';
        case 'operations':
            return 'yellow';
        case 'lessons':
            return 'green';
        case 'students':
            return 'navy';
        case 'messages':
            return 'blue';
        case 'staff':
            return 'blue';
        case 'vehicles':
            return 'gray';
        case 'finances':
            return 'green';
        case 'quality':
            return 'red';
        case 'analytics':
            return 'navy';
    }
};

const getAreaMetrics = (
    areaKey: SchoolAreaDefinition['key'],
    dashboard: SchoolDashboardData,
): SchoolAreaMetric[] => {
    const operationCount =
        dashboard.studentsWaitingForInstructor.length +
        dashboard.studentsWithoutFirstLesson.length +
        dashboard.pendingInstructorProposals.length +
        dashboard.myPendingLessons.length;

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
                    value: dashboard.studentsWaitingForInstructor.length,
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
                    value: dashboard.studentsWaitingForInstructor.length,
                },
                {
                    label: 'Pierwsza jazda',
                    value: dashboard.studentsWithoutFirstLesson.length,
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
        case 'finances': {
            const latestRevenue = dashboard.finances[0]?.revenue ?? 0;

            return [
                { label: 'Wpływy', value: formatMoney(latestRevenue) },
                { label: 'Oferty', value: dashboard.pricing.activeOffersCount },
                {
                    label: 'Zapisy',
                    value: dashboard.pricing.acceptingEnrollmentsCount,
                },
            ];
        }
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

export const SchoolAreaGrid = ({
    schoolDetails,
    dashboard,
    className,
}: {
    schoolDetails: SchoolDetails;
    dashboard: SchoolDashboardData;
    className?: string;
}) => {
    // No cap: the backend registry decides which modules this membership
    // reaches, and a hardcoded limit here silently swallowed the tenth one
    // (SHELL-03) while every test and the parity validator stayed green.
    const areas = getAccessibleSchoolAreas(schoolDetails);

    return (
        <section className={cn('space-y-4', className)}>
            <div className="space-y-1">
                <h2 className="font-archivo text-xl font-bold tracking-tight">
                    Centrum zarządzania
                </h2>
                <p className="text-muted-foreground text-sm">
                    Wybierz obszar szkoły. Szczegółowe sprawy i zakładki są
                    dostępne dopiero na podstronach.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                {areas.map((area) => {
                    const metrics = getAreaMetrics(area.key, dashboard);
                    const operationMetric = metrics.find(
                        (metric) => metric.label === 'Do zrobienia',
                    );
                    const operationCount = Number(operationMetric?.value ?? 0);

                    return (
                        <SchoolAreaCard
                            key={area.key}
                            title={area.title}
                            description={area.description}
                            href={area.href(schoolDetails.slug, schoolDetails)}
                            icon={area.icon}
                            iconColor={getAreaIconColor(area.key)}
                            metrics={metrics}
                            priority={
                                area.key === 'operations' && operationCount > 0
                                    ? 'attention'
                                    : 'default'
                            }
                        />
                    );
                })}
            </div>
        </section>
    );
};
