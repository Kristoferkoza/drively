import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import { type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

export interface SchoolAreaMetric {
    label: string;
    value: string | number;
    variant?: BadgeVariant;
}

export interface SchoolAreaCardProps {
    title: string;
    description: string;
    href: string;
    icon: LucideIcon;
    metrics: SchoolAreaMetric[];
    priority?: 'default' | 'attention';
}

// A number that means trouble is coloured, everything else stays neutral: the
// tile is read by scanning figures, so only the exceptions may shout.
const metricValueClasses: Partial<Record<BadgeVariant, string>> = {
    destructive: 'text-danger-text',
    warning: 'text-warning-text',
    success: 'text-success-text',
};

const AreaGlyph = ({ icon: Icon }: { icon: LucideIcon }) => (
    <Icon
        className="text-muted-foreground size-5 shrink-0"
        aria-hidden="true"
    />
);

/**
 * One module tile of the school hub.
 *
 * Content follows the module registry (`L26-SHELL-01`); the presentation
 * follows the approved dashboard mockup. Counters read as metrics (Archivo,
 * tabular figures, label underneath), the glyph is monochrome - the tinted
 * icon chip and the per-module colour map made ten tiles look like a rainbow
 * of a template dashboard, and the colour carried no meaning. The tile that
 * needs attention is the single marked card on the screen.
 */
export const SchoolAreaCard = ({
    title,
    description,
    href,
    icon,
    metrics,
    priority = 'default',
}: SchoolAreaCardProps) => (
    <Link href={href} className="group focus-ring block h-full rounded-lg">
        <Card
            variant={priority === 'attention' ? 'summary' : 'interactive'}
            marker={priority === 'attention'}
            className="h-full"
        >
            <CardHeader className="p-5 pb-0">
                <div className="flex min-w-0 items-start gap-3">
                    <AreaGlyph icon={icon} />
                    <div className="min-w-0 space-y-1">
                        <CardTitle className="font-heading truncate text-lg group-hover:underline group-hover:underline-offset-4">
                            {title}
                        </CardTitle>
                        <p className="text-muted-foreground line-clamp-2 text-sm">
                            {description}
                        </p>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col justify-end p-5 pt-4">
                {metrics.length > 0 ? (
                    <dl className="flex flex-wrap gap-x-6 gap-y-3">
                        {metrics.map((metric) => (
                            <div
                                key={`${metric.label}-${metric.value}`}
                                className="min-w-0"
                            >
                                <dd
                                    className={cn(
                                        'font-heading text-xl leading-none font-bold tabular-nums',
                                        metric.variant
                                            ? metricValueClasses[metric.variant]
                                            : undefined,
                                    )}
                                >
                                    {metric.value}
                                </dd>
                                <dt className="text-muted-foreground mt-1 truncate text-xs">
                                    {metric.label}
                                </dt>
                            </div>
                        ))}
                    </dl>
                ) : null}
            </CardContent>
        </Card>
    </Link>
);
