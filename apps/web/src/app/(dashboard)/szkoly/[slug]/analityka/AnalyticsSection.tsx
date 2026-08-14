import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface AnalyticsSectionProps {
    /**
     * ReactNode rather than string: several reports interpolate a number or a
     * pluralised phrase into their heading.
     */
    title: ReactNode;
    description: ReactNode;
    children: ReactNode;
}

/** The surface every analytics report sits on. */
export const AnalyticsSection = ({
    title,
    description,
    children,
}: AnalyticsSectionProps) => (
    <Card>
        <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription className="text-xs">{description}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">{children}</CardContent>
    </Card>
);

interface ProportionBarProps {
    value: number;
    /** Largest value in the list, so the bars share one scale. */
    max: number;
    /** Height, applied to the track and the fill alike. */
    className?: string;
}

/**
 * The share-of-the-largest bar the reports draw next to a count. It is a
 * decoration for the number beside it, so it stays hidden from assistive
 * technology and lives here rather than in the shared ui barrel.
 */
export const ProportionBar = ({
    value,
    max,
    className,
}: ProportionBarProps) => (
    <div className={cn('bg-muted rounded-full', className)} aria-hidden="true">
        <div
            className={cn('bg-primary rounded-full', className)}
            style={{
                width: `${Math.round((value / Math.max(max, 1)) * 100)}%`,
            }}
        />
    </div>
);
