import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface EntityListEmptyStateProps {
    icon: LucideIcon;
    title: string;
    description: string;
    action?: ReactNode;
    className?: string;
}

/**
 * Shared empty state for entity lists and tables.
 */
export const EntityListEmptyState = ({
    icon: Icon,
    title,
    description,
    action,
    className,
}: EntityListEmptyStateProps) => (
    <Card className={className}>
        <CardContent className="flex flex-col items-center justify-center gap-4 py-12 text-center">
            <div className="bg-muted text-muted-foreground flex size-14 items-center justify-center rounded-full">
                <Icon className="size-7 shrink-0" aria-hidden="true" />
            </div>
            <div className="space-y-1">
                <h2 className="text-lg font-bold">{title}</h2>
                <p className={cn('text-muted-foreground max-w-lg text-sm')}>
                    {description}
                </p>
            </div>
            {action ? <div>{action}</div> : null}
        </CardContent>
    </Card>
);
