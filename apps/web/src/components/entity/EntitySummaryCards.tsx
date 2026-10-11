import type { ReactNode } from 'react';
import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import { MetricTile, MetricTileGrid } from '@/components/metrics';

import { cn } from '@/lib/cn';

interface EntitySummaryCardItem {
    label: string;
    value: ReactNode;
    helper?: ReactNode;
    icon: LucideIcon;
    /** Opens the list this tile counts. */
    href?: string;
    /** The list is filtered to this tile. */
    current?: boolean;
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
        {items.map(({ label, value, helper, icon, href, current }) => {
            const tile = (
                <MetricTile
                    variant={tileVariant}
                    icon={icon}
                    label={label}
                    value={value}
                    helper={helper}
                    className={cn(
                        href &&
                            'hover:border-primary/40 h-full transition-colors',
                        current && 'border-primary ring-primary/20 ring-2',
                    )}
                />
            );

            return href ? (
                <Link
                    key={label}
                    href={href}
                    aria-current={current ? 'true' : undefined}
                    className="focus-visible:focus-ring block rounded-lg"
                >
                    {tile}
                </Link>
            ) : (
                <div key={label}>{tile}</div>
            );
        })}
    </MetricTileGrid>
);
