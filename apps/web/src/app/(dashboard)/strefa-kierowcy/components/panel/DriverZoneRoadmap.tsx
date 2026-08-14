import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { learnerJourneyStepGuides } from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/stepGuides';
import { driverZoneRoutes } from '@/lib/routes';

import type { RoadmapRow, RoadmapStatus } from '../../lib/panel/roadmap';

interface DriverZoneRoadmapProps {
    rows: RoadmapRow[];
}

/**
 * Status tone, with the label always carrying the meaning in words: colour
 * alone would leave the row unreadable for anybody who cannot see it.
 */
const STATUS_VARIANTS: Record<RoadmapStatus, BadgeVariant> = {
    DONE: 'success',
    IN_PROGRESS: 'default',
    WAITING_SCHOOL: 'pending',
    BLOCKED: 'secondary',
    NOT_APPLICABLE: 'secondary',
};

const getStepHref = (stepId: string): string | null => {
    const guide = learnerJourneyStepGuides.find(
        (item) => item.stepId === stepId,
    );

    return guide
        ? driverZoneRoutes.learnerJourneyStep.format({ stepSlug: guide.slug })
        : null;
};

export const DriverZoneRoadmap = ({ rows }: DriverZoneRoadmapProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Twoja droga</CardTitle>
        </CardHeader>
        <CardContent className="divide-border divide-y p-0">
            {rows.map((row) => {
                const href = getStepHref(row.stepId);
                const content = (
                    <div className="flex items-start gap-4">
                        <span className="text-muted-foreground text-sm font-bold tabular-nums">
                            {row.ordinal}
                        </span>

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="font-bold">{row.stage}</p>
                                <Badge
                                    variant={STATUS_VARIANTS[row.status]}
                                    showIcon={false}
                                >
                                    {row.statusLabel}
                                </Badge>
                            </div>

                            <p className="text-muted-foreground text-sm">
                                {row.title}
                            </p>

                            {row.blockedReason && (
                                <p className="text-muted-foreground text-xs">
                                    {row.blockedReason}
                                </p>
                            )}
                        </div>

                        {href && (
                            <ChevronRight
                                className="text-muted-foreground group-hover:text-primary-text mt-1 size-4 shrink-0 transition-colors"
                                aria-hidden="true"
                            />
                        )}
                    </div>
                );

                if (!href) {
                    return (
                        <div key={row.stepId} className="px-6 py-4">
                            {content}
                        </div>
                    );
                }

                return (
                    <Link
                        key={row.stepId}
                        href={href}
                        className="focus-visible:focus-ring group block px-6 py-4"
                    >
                        {content}
                    </Link>
                );
            })}
        </CardContent>
    </Card>
);
