import type { ReactNode } from 'react';

import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { calculatePercent } from '@/lib/formatters/number';

interface AnalyticsSectionProps {
    /** ReactNode, not string: several reports interpolate a number into their heading. */
    title: ReactNode;
    description: ReactNode;
    children: ReactNode;
    /** The address an answer tile at the top of the page opens. */
    id?: string;
}

/** The surface every analytics report sits on. */
export const AnalyticsSection = ({
    title,
    description,
    children,
    id,
}: AnalyticsSectionProps) => (
    <Card id={id} className="scroll-mt-6">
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

/** Decoration for the number beside it, so it stays hidden from assistive technology. */
export const ProportionBar = ({
    value,
    max,
    className,
}: ProportionBarProps) => (
    <div className={cn('bg-muted rounded-full', className)} aria-hidden="true">
        <div
            className={cn('bg-primary rounded-full', className)}
            style={{
                width: `${calculatePercent(value, max)}%`,
            }}
        />
    </div>
);
