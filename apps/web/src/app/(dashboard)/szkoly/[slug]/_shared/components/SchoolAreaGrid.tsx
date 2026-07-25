import type { BgIconColor } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolDetails } from '../../lib/schemas';
import { getAreaMetrics } from '../lib/schoolAreaMetrics';
import type { SchoolAreaDefinition } from '../lib/schoolAreaNavigation';
import { getAccessibleSchoolAreas } from '../lib/schoolAreaNavigation';
import { SchoolAreaCard } from './SchoolAreaCard';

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
