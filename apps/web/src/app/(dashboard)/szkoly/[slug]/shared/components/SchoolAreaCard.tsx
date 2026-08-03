import Link from 'next/link';

import type { LucideIcon } from 'lucide-react';

import { type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';

import type { SchoolAreaHighlight } from '../lib/schoolAreaHighlights';
import { formatMoney } from '../lib/schoolAreaMetrics';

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
    highlight?: SchoolAreaHighlight | null;
    className?: string;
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

// The card is a single link, so nothing inside it may be interactive: the rows
// name the pending work, the module page is where it gets handled.
const AreaTasks = ({
    highlight,
}: {
    highlight: Extract<SchoolAreaHighlight, { kind: 'tasks' }>;
}) => (
    <div className="border-border mt-4 border-t pt-3">
        {/* One column. Two of them turned a short list of pending cases into
            something the eye has to scan in a Z shape, and the order (deadlines
            first) stopped being readable. */}
        <ul className="space-y-2">
            {highlight.tasks.map((task) => (
                <li
                    key={task.id}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5"
                >
                    <span className="truncate text-sm font-bold">
                        {task.title}
                    </span>
                    <span className="text-muted-foreground text-xs">
                        {task.detail}
                    </span>
                </li>
            ))}
        </ul>
        {highlight.moreCount > 0 ? (
            <p className="text-muted-foreground mt-2 text-xs">
                i {highlight.moreCount} więcej
            </p>
        ) : null}
    </div>
);

// A chart drawn in CSS: twelve ratios need no charting library, and the tile
// must render on the server like the rest of the hub.
const AreaTrend = ({
    highlight,
}: {
    highlight: Extract<SchoolAreaHighlight, { kind: 'trend' }>;
}) => {
    const max = Math.max(...highlight.points.map((point) => point.value));

    return (
        <figure className="border-border mt-4 border-t pt-3">
            {/* The chart names itself: the metric above it is this month, the
                bars are the year, and unlabelled bars said neither. */}
            <figcaption className="text-muted-foreground mb-2 text-xs">
                Wpływy w kolejnych miesiącach
            </figcaption>
            {/* A vertical scale, because bars alone cannot tell 100 zł from
                100 000 zł. Two marks are enough on a tile: the top of the chart
                and its floor. */}
            <div className="flex gap-2">
                <div className="text-muted-foreground flex flex-col justify-between text-[10px] tabular-nums">
                    <span>{formatMoney(max)}</span>
                    <span>0</span>
                </div>

                <div className="min-w-0 flex-1">
                    <div className="border-border flex h-24 items-end gap-1 border-t border-b">
                        {highlight.points.map((point) => (
                            // `title` gives the exact figure on hover without
                            // making the bar interactive: the whole tile is one
                            // link, so a real tooltip component would put a
                            // control inside an anchor.
                            <div
                                key={point.fullLabel}
                                className="bg-primary/70 hover:bg-primary min-h-[2px] flex-1 rounded-t-md transition-colors"
                                style={{
                                    height: `${(point.value / max) * 100}%`,
                                }}
                                title={`${point.fullLabel}: ${formatMoney(point.value)}`}
                            />
                        ))}
                    </div>

                    {/* Twelve labels do not fit on a phone, so a narrow screen
                        keeps every third one: the axis still reads as a year
                        instead of an unlabelled row of bars. */}
                    <div className="mt-1 flex gap-1" aria-hidden="true">
                        {highlight.points.map((point, index) => (
                            <span
                                key={point.fullLabel}
                                className="text-muted-foreground flex-1 truncate text-center text-[10px]"
                            >
                                <span
                                    className={
                                        index % 3 === 0
                                            ? undefined
                                            : 'hidden sm:inline'
                                    }
                                >
                                    {point.label}
                                </span>
                            </span>
                        ))}
                    </div>
                </div>
            </div>
            <p className="sr-only">
                {highlight.points
                    .map(
                        (point) =>
                            `${point.fullLabel} ${formatMoney(point.value)}`,
                    )
                    .join(', ')}
                .
            </p>
        </figure>
    );
};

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
    highlight,
    className,
}: SchoolAreaCardProps) => (
    <Link
        href={href}
        className={cn(
            'group focus-visible:focus-ring block h-full rounded-lg',
            className,
        )}
    >
        {/* No marker in the hub: the "Wymaga uwagi" band already says which
            cards are waiting, and the rule allows one marker per view. */}
        {/* Cards in one row share a height: a tile with no numbers standing
            shorter than its neighbours read as broken rather than as empty.
            The content still starts at the top, so the spare room falls at the
            bottom instead of opening a hole in the middle. */}
        <Card
            variant={priority === 'attention' ? 'summary' : 'interactive'}
            className="h-full"
        >
            <CardHeader className="p-5 pb-0">
                {/* The glyph shares a line with the title, so it sits on the
                    text baseline instead of floating above a block that starts
                    lower than its own box. */}
                <div className="flex min-w-0 items-center gap-2.5">
                    <AreaGlyph icon={icon} />
                    <CardTitle className="font-heading truncate text-lg group-hover:underline group-hover:underline-offset-4">
                        {title}
                    </CardTitle>
                </div>
                <p className="text-muted-foreground line-clamp-2 text-sm">
                    {description}
                </p>
            </CardHeader>

            {/* The card sizes to its own content: pushing metrics to a shared
                bottom edge turned every neighbour of the tall finances tile
                into an empty box. */}
            <CardContent className="p-5 pt-4">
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

                {highlight?.kind === 'tasks' ? (
                    <AreaTasks highlight={highlight} />
                ) : null}
                {highlight?.kind === 'trend' ? (
                    <AreaTrend highlight={highlight} />
                ) : null}
            </CardContent>
        </Card>
    </Link>
);
