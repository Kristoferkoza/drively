import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { IconText } from '@/components/IconText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

import type {
    LearnerJourneyChecklistSummary,
    LearnerJourneyProfile,
} from './learnerJourneyData';
import {
    learnerJourneyPlannerIcon,
    learnerJourneySummaryIcon,
} from './learnerJourneyData';

interface DriverZoneLearnerJourneyPreviewProps {
    profile: LearnerJourneyProfile;
    checklistSummary: LearnerJourneyChecklistSummary;
}

export const DriverZoneLearnerJourneyPreview = ({
    profile,
    checklistSummary,
}: DriverZoneLearnerJourneyPreviewProps) => {
    const SummaryIcon = learnerJourneySummaryIcon;
    const PlannerIcon = learnerJourneyPlannerIcon;

    return (
        <Card variant="summary">
            <CardContent className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-5">
                    <div className="flex items-start gap-4">
                        <BgIcon icon={SummaryIcon} color="green" size="lg" />
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center gap-2">
                                <p className="text-primary-text text-sm font-bold">
                                    Główny punkt startowy
                                </p>
                                <Badge variant="primary">
                                    {profile.sourceBadge}
                                </Badge>
                                <Badge variant="default">
                                    {profile.progressPercent}% ścieżki
                                </Badge>
                            </div>
                            <div className="space-y-2">
                                <h2 className="text-2xl font-bold text-balance">
                                    Droga do prawa jazdy
                                </h2>
                                <p className="text-muted-foreground max-w-3xl text-sm">
                                    Jeden uporządkowany proces od wyboru
                                    kategorii i formalności, przez szkołę oraz
                                    teorię, aż po egzamin i pierwsze jazdy po
                                    zdaniu. Hub pokazuje teraz aktualny etap i
                                    najbliższy krok na podstawie preferencji
                                    Strefy Kierowcy.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div className="bg-background/70 rounded-xl border p-4">
                        <p className="text-muted-foreground text-xs">
                            Aktualny etap
                        </p>
                        <p className="mt-1 font-bold">{profile.title}</p>
                        <p className="text-muted-foreground mt-1 text-sm">
                            {profile.description}
                        </p>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button asChild>
                            <Link
                                href={driverZoneRoutes.learnerJourney.format()}
                            >
                                Zobacz cały plan
                                <ArrowRight
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                        {profile.recommendedActions
                            .slice(0, 2)
                            .map((action) => (
                                <Button
                                    key={action.href}
                                    asChild
                                    variant="outline"
                                >
                                    <Link href={action.href}>
                                        {action.label}
                                    </Link>
                                </Button>
                            ))}
                    </div>
                </div>

                <div className="bg-background/70 space-y-4 rounded-xl border p-4">
                    <IconText
                        icon={PlannerIcon}
                        showBackground
                        bgColor="blue"
                        bgSize="sm"
                    >
                        <h3 className="font-bold">Najbliższe działania</h3>
                    </IconText>

                    <div className="bg-muted/40 rounded-lg border p-3">
                        <p className="text-muted-foreground text-xs">
                            Następny punkt checklisty
                        </p>
                        <p className="mt-1 text-sm font-bold">
                            {checklistSummary.activeItemTitle}
                        </p>
                        <p className="text-muted-foreground mt-1 text-xs">
                            {checklistSummary.completedCount}/
                            {checklistSummary.totalCount} kroków za Tobą
                        </p>
                    </div>

                    <div className="space-y-3">
                        {profile.recommendedActions.map((action) => (
                            <Link
                                key={action.href}
                                href={action.href}
                                className="hover:bg-muted/70 block rounded-lg p-2 transition-colors"
                            >
                                <IconText
                                    as="span"
                                    icon={CheckCircle2}
                                    align="start"
                                    size="sm"
                                    iconTone="primary"
                                >
                                    <span className="block space-y-1">
                                        <span className="block text-sm font-bold">
                                            {action.label}
                                        </span>
                                        <span className="text-muted-foreground block text-xs">
                                            {action.description}
                                        </span>
                                    </span>
                                </IconText>
                            </Link>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
