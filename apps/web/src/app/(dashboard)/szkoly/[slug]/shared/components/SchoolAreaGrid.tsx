import { cn } from '@/lib/cn';

import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolDetails } from '../../lib/schemas';
import { getAreaHighlight } from '../lib/schoolAreaHighlights';
import { getAreaMetrics } from '../lib/schoolAreaMetrics';
import { getAccessibleSchoolAreas } from '../lib/schoolAreaNavigation';
import { SchoolAreaCard, type SchoolAreaMetric } from './SchoolAreaCard';

// A module asks for attention when one of its own numbers says so: a warning or
// danger metric above zero. Nothing here is hardcoded per module, so a new
// module joins the top band the day its metric starts warning.
const needsAttention = (metrics: SchoolAreaMetric[]) =>
    metrics.some(
        (metric) =>
            (metric.variant === 'warning' ||
                metric.variant === 'destructive') &&
            Number(String(metric.value).replace(/\s/g, '')) > 0,
    );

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
    const areas = getAccessibleSchoolAreas(schoolDetails).map((area) => ({
        area,
        metrics: getAreaMetrics(area.key, dashboard, schoolDetails.permissions),
        highlight: getAreaHighlight(area.key, dashboard),
    }));

    const urgent = areas.filter((item) => needsAttention(item.metrics));
    const rest = areas.filter((item) => !needsAttention(item.metrics));

    // A card is wide because it has something to show, never because of where
    // it sits: a membership without that module leaves no gap to patch.
    const renderCard = (
        { area, metrics, highlight }: (typeof areas)[number],
        wideClassName: string,
    ) => (
        <SchoolAreaCard
            key={area.key}
            title={area.title}
            description={area.description}
            href={area.href(schoolDetails.slug, schoolDetails)}
            icon={area.icon}
            metrics={metrics}
            priority={needsAttention(metrics) ? 'attention' : 'default'}
            highlight={highlight}
            className={highlight ? wideClassName : undefined}
        />
    );

    return (
        <section className={cn('space-y-6', className)}>
            {urgent.length > 0 ? (
                <div className="space-y-3">
                    <h2 className="font-heading text-xl font-bold tracking-tight">
                        Wymaga uwagi
                    </h2>
                    {/* Dense flow, so a role that reaches fewer modules still
                        gets a packed board instead of holes where the wide
                        cards would have been. */}
                    <div className="grid grid-flow-row-dense grid-cols-1 gap-4 xl:grid-cols-2">
                        {urgent.map((item) =>
                            renderCard(item, 'xl:col-span-2'),
                        )}
                    </div>
                </div>
            ) : null}

            <div className="space-y-3">
                <div className="space-y-1">
                    <h2 className="font-heading text-xl font-bold tracking-tight">
                        {urgent.length > 0
                            ? 'Pozostałe obszary'
                            : 'Centrum zarządzania'}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Wybierz obszar szkoły. Szczegółowe sprawy i zakładki są
                        dostępne dopiero na podstronach.
                    </p>
                </div>

                <div className="grid grid-flow-row-dense grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
                    {rest.map((item) => renderCard(item, 'sm:col-span-2'))}
                </div>
            </div>
        </section>
    );
};
