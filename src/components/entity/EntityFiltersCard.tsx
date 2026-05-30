import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface EntityFiltersCardProps {
    children: ReactNode;
    title?: string;
    description?: string;
    className?: string;
    contentClassName?: string;
}

/**
 * Shared card wrapper for filters and lightweight list toolbars.
 */
export const EntityFiltersCard = ({
    children,
    title,
    description,
    className,
    contentClassName,
}: EntityFiltersCardProps) => (
    <Card className={className}>
        {title || description ? (
            <CardHeader className="pb-2">
                {title ? <CardTitle>{title}</CardTitle> : null}
                {description ? (
                    <CardDescription>{description}</CardDescription>
                ) : null}
            </CardHeader>
        ) : null}
        <CardContent
            className={cn(
                title || description ? 'pt-2' : 'p-4',
                contentClassName,
            )}
        >
            {children}
        </CardContent>
    </Card>
);
