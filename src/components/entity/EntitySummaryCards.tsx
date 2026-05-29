import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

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
    <div className={cn('grid gap-3 sm:grid-cols-2 xl:grid-cols-4', className)}>
        {items.map(({ label, value, helper, icon: Icon }) => (
            <Card key={label}>
                <CardContent className="flex items-center gap-3 p-4">
                    <div className="bg-muted flex size-10 items-center justify-center rounded-full">
                        <Icon className="size-5 shrink-0" aria-hidden="true" />
                    </div>
                    <div>
                        <p className="text-muted-foreground text-xs">{label}</p>
                        <p className="text-xl font-bold tabular-nums">
                            {value}
                        </p>
                        {helper && (
                            <p className="text-muted-foreground mt-1 text-xs">
                                {helper}
                            </p>
                        )}
                    </div>
                </CardContent>
            </Card>
        ))}
    </div>
);
