import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';

export interface EntitySummaryCardItem {
    label: string;
    value: ReactNode;
    helper?: ReactNode;
    icon: LucideIcon;
}

interface EntitySummaryCardsProps {
    items: EntitySummaryCardItem[];
    className?: string;
}

/**
 * Shared summary-card grid used by list modules.
 */
export const EntitySummaryCards = ({
    items,
    className,
}: EntitySummaryCardsProps) => (
    <MetricTileGrid className={className}>
        {items.map(({ label, value, helper, icon }) => (
            <MetricTile
                key={label}
                variant="card"
                icon={icon}
                label={label}
                value={value}
                helper={helper}
            />
        ))}
    </MetricTileGrid>
);
