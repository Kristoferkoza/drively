import type { ReactNode } from 'react';
import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { EmptyState } from '@/components/EmptyState';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';

import { DashboardCardWrapper } from '../../components/DashboardCardWrapper';
import { getQueueCardRows } from '../lib/queue-card-rows';

interface OperationsQueueCardProps<TItem> {
    title: string;
    description: string;
    icon: LucideIcon;
    iconColor: BgIconColor;
    /** Set on the standalone tab, where this card is the whole subject. */
    marker?: boolean;
    /** The full list the card summarises: its header button and its "+N" both open it; none on the card's own tab. */
    fullList?: { href: string; label: string };
    items: TItem[];
    /** The backend's count, which can exceed the preview it sends as items. */
    totalCount: number;
    /** How many rows the overview shows before it only counts the rest. */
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
    fullList,
    items,
    totalCount,
    limit,
    itemKey,
    empty,
    moreSuffix,
    rowClassName,
    children,
}: OperationsQueueCardProps<TItem>) => {
    // The standalone tab is the list itself, so only the overview cuts it.
    const { visibleItems, moreCount } = getQueueCardRows(items, {
        limit: marker ? undefined : limit,
        totalCount,
    });

    return (
        <DashboardCardWrapper
            title={title}
            marker={marker}
            description={description}
            icon={icon}
            iconColor={iconColor}
            headerRight={
                fullList && (
                    <Button variant="outline" size="sm" asChild>
                        <Link href={fullList.href}>{fullList.label}</Link>
                    </Button>
                )
            }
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

                    {moreCount > 0 &&
                        (fullList ? (
                            <Link
                                href={fullList.href}
                                className="focus-visible:focus-ring text-primary-text mt-1 flex items-center justify-center rounded-md text-center text-sm font-bold max-sm:min-h-11"
                            >
                                +{moreCount} więcej {moreSuffix}
                            </Link>
                        ) : (
                            <p className="text-muted-foreground mt-1 text-center text-sm">
                                +{moreCount} więcej {moreSuffix}
                            </p>
                        ))}
                </div>
            )}
        </DashboardCardWrapper>
    );
};
