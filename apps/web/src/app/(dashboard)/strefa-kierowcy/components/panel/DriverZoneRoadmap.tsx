import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { learnerJourneyStepGuides } from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/stepGuides';
import { driverZoneRoutes } from '@/lib/routes';

import type { RoadmapRow, RoadmapStatus } from '../../lib/panel/roadmap';
import {
    DECLARATION_LABELS,
    DECLARATION_STEP_IDS,
    type LearnerDeclaration,
    type LearnerDeclarationKind,
} from '../../lib/schemas';
import { DriverZoneDeclarationForm } from './DriverZoneDeclarationForm';

interface DriverZoneRoadmapProps {
    rows: RoadmapRow[];
    declarations: LearnerDeclaration[];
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

const DECLARATION_KINDS = Object.keys(
    DECLARATION_LABELS,
) as LearnerDeclarationKind[];

const getStepDeclarationKinds = (stepId: string): LearnerDeclarationKind[] =>
    DECLARATION_KINDS.filter(
        // eslint-disable-next-line security/detect-object-injection -- kind comes from the enum above
        (kind) => DECLARATION_STEP_IDS[kind] === stepId,
    );

const getStepHref = (stepId: string): string | null => {
    const guide = learnerJourneyStepGuides.find(
        (item) => item.stepId === stepId,
    );

    return guide
        ? driverZoneRoutes.learnerJourneyStep.format({ stepSlug: guide.slug })
        : null;
};

export const DriverZoneRoadmap = ({
    rows,
    declarations,
}: DriverZoneRoadmapProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Twoja droga</CardTitle>
        </CardHeader>
        <CardContent className="divide-border divide-y p-0">
            {rows.map((row) => {
                const href = getStepHref(row.stepId);
                const declarationKinds = getStepDeclarationKinds(row.stepId);

                return (
                    <div key={row.stepId} className="space-y-3 px-6 py-4">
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

                                {/* The link wraps the description only: an
                                    action nested inside a link reads as one
                                    control and traps the keyboard. */}
                                {href ? (
                                    <Link
                                        href={href}
                                        className="focus-visible:focus-ring text-muted-foreground hover:text-foreground inline-flex items-center gap-1 text-sm"
                                    >
                                        {row.title}
                                        <ChevronRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                ) : (
                                    <p className="text-muted-foreground text-sm">
                                        {row.title}
                                    </p>
                                )}

                                {row.blockedReason && (
                                    <p className="text-muted-foreground text-xs">
                                        {row.blockedReason}
                                    </p>
                                )}
                            </div>
                        </div>

                        {declarationKinds.length > 0 && (
                            <div className="flex flex-col gap-2 pl-8">
                                {declarationKinds.map((kind) => {
                                    const declaration = declarations.find(
                                        (item) => item.kind === kind,
                                    );

                                    return (
                                        <div
                                            key={kind}
                                            className="flex flex-wrap items-center gap-2"
                                        >
                                            {declaration && (
                                                <p className="text-muted-foreground text-xs">
                                                    Twoja notatka:{' '}
                                                    {declaration.kindLabel.toLowerCase()}
                                                    ,{' '}
                                                    <DateTime
                                                        date={
                                                            declaration.happenedOn
                                                        }
                                                        format="date"
                                                    />
                                                </p>
                                            )}

                                            <DriverZoneDeclarationForm
                                                kind={kind}
                                                declarationUuid={
                                                    declaration?.uuid
                                                }
                                                happenedOn={
                                                    declaration?.happenedOn
                                                        .toISOString()
                                                        .slice(0, 10) ?? ''
                                                }
                                                note={declaration?.note ?? ''}
                                            />
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                );
            })}
        </CardContent>
    </Card>
);
