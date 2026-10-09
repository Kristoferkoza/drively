import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';

interface EntitySummaryCardItem {
    label: string;
    value: ReactNode;
    helper?: ReactNode;
    icon: LucideIcon;
}

interface EntitySummaryCardsProps {
    items: EntitySummaryCardItem[];
    className?: string;
    /** `bordered` where the counters stand above cards that open something, so they do not read as one. */
    tileVariant?: 'card' | 'bordered';
}

/**
 * Shared summary-card grid used by list modules.
 */
export const EntitySummaryCards = ({
    items,
    className,
    tileVariant = 'card',
}: EntitySummaryCardsProps) => (
    <MetricTileGrid className={className}>
        {items.map(({ label, value, helper, icon }) => (
            <MetricTile
                key={label}
                variant={tileVariant}
                icon={icon}
                label={label}
                value={value}
                helper={helper}
            />
        ))}
    </MetricTileGrid>
);
