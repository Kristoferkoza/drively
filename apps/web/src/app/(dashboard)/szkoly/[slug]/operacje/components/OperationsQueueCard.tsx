import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { EmptyState } from '@/components/EmptyState';

import { cn } from '@/lib/cn';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';

interface OperationsQueueCardProps<TItem> {
    title: string;
    description: string;
    icon: LucideIcon;
    iconColor: BgIconColor;
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
    /** The link out of the card, into the full list it summarises. */
    headerAction: ReactNode;
    items: TItem[];
    /** How many rows the card shows before it only counts the rest. */
    limit: number;
    itemKey: (item: TItem) => string;
    empty: { icon: LucideIcon; title: string; description: string };
    /** Completes "+3 więcej ...", so it names what is left to do. */
    moreSuffix: string;
    /** Replaces the neutral row background, for a queue that is a problem. */
    rowClassName?: string;
    children: (item: TItem) => ReactNode;
}

/** The number the list is cut at is the point of the card, so it sits next to the count. */
export const OperationsQueueCard = <TItem,>({
    title,
    description,
    icon,
    iconColor,
    marker,
    headerAction,
    items,
    limit,
    itemKey,
    empty,
    moreSuffix,
    rowClassName,
    children,
}: OperationsQueueCardProps<TItem>) => {
    const visibleItems = items.slice(0, limit);
    const moreCount = Math.max(0, items.length - visibleItems.length);

    return (
        <DashboardCardWrapper
            title={title}
            marker={marker}
            description={description}
            icon={icon}
            iconColor={iconColor}
            headerRight={headerAction}
            contentClassName="px-4 pt-2"
        >
            {visibleItems.length === 0 ? (
                <EmptyState
                    icon={empty.icon}
                    title={empty.title}
                    description={empty.description}
                    variant="inline"
                />
            ) : (
                <div className="space-y-3">
                    {visibleItems.map((item) => (
                        <div
                            key={itemKey(item)}
                            className={cn(
                                'rounded-md px-4 py-3',
                                rowClassName ?? 'bg-muted/50',
                            )}
                        >
                            {children(item)}
                        </div>
                    ))}

                    {moreCount > 0 && (
                        <p className="text-primary-text mt-1 text-center text-sm font-bold">
                            +{moreCount} więcej {moreSuffix}
                        </p>
                    )}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
