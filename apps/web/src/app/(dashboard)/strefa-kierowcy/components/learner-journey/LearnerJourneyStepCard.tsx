import Link from 'next/link';

import {
    ArrowRight,
    CheckCircle2,
    CircleDot,
    Clock3,
    type LucideIcon,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { getLearnerJourneyStepGuideByStepId } from '@/app/(public)/strefa-kierowcy/droga-do-prawa-jazdy/lib/stepGuides';
import { cn } from '@/lib/cn';
import { driverZoneRoutes } from '@/lib/routes';

import type {
    LearnerJourneyStep,
    LearnerJourneyStepStatus,
} from './learnerJourneyData';

interface LearnerJourneyStepStatusMeta {
    badgeVariant: BadgeVariant;
    icon: LucideIcon;
    label: string;
}

const getStepStatusMeta = (
    status: LearnerJourneyStepStatus,
): LearnerJourneyStepStatusMeta => {
    switch (status) {
        case 'completed':
            return {
                badgeVariant: 'success',
                icon: CheckCircle2,
                label: 'Zrobione',
            };
        case 'active':
            return {
                badgeVariant: 'primary',
                icon: CircleDot,
                label: 'Teraz',
            };
        case 'upcoming':
            return {
                badgeVariant: 'default',
                icon: Clock3,
                label: 'Następne',
            };
    }
};

interface LearnerJourneyStepCardProps {
    step: LearnerJourneyStep;
    status: LearnerJourneyStepStatus;
}

export const LearnerJourneyStepCard = ({
    step,
    status,
}: LearnerJourneyStepCardProps) => {
    const Icon = step.icon;
    const statusMeta = getStepStatusMeta(status);
    // The step-by-step instructions for this stage, when they exist
    // (L26-DZ-05). The card says what the stage is; the guide says how to take
    // it, which is the part somebody who has never done this actually needs.
    const guide = getLearnerJourneyStepGuideByStepId(step.id);
    const StatusIcon = statusMeta.icon;

    return (
        <Card
            className={cn(
                'h-full',
                status === 'active' && 'border-primary/60 bg-primary/5',
            )}
        >
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <BgIcon icon={Icon} color={step.color} />
                        <div className="space-y-1">
                            <Badge variant="default">Krok {step.order}</Badge>
                            <p className="text-muted-foreground text-xs">
                                {step.stage}
                            </p>
                        </div>
                    </div>
                    <Badge variant={statusMeta.badgeVariant} icon={StatusIcon}>
                        {statusMeta.label}
                    </Badge>
                </div>

                <div className="space-y-2">
                    <h2 className="text-lg font-bold text-balance">
                        {step.title}
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        {step.description}
                    </p>
                </div>
            </CardHeader>

            <CardContent className="flex flex-1 flex-col gap-4">
                <ul className="space-y-2 text-sm">
                    {step.checklist.map((item) => (
                        <li key={item} className="flex gap-2">
                            <CheckCircle2
                                className="text-primary-text mt-0.5 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>

                <div className="mt-auto flex flex-wrap gap-2">
                    <Button asChild size="sm">
                        <Link href={step.primaryAction.href}>
                            {step.primaryAction.label}
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                    {guide && (
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={driverZoneRoutes.learnerJourneyStep.format(
                                    { stepSlug: guide.slug },
                                )}
                            >
                                Instrukcja krok po kroku
                            </Link>
                        </Button>
                    )}
                    {step.secondaryAction && (
                        <Button asChild size="sm" variant="outline">
                            <Link href={step.secondaryAction.href}>
                                {step.secondaryAction.label}
                            </Link>
                        </Button>
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
