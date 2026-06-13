import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';

import {
    learnerJourneyNextStepCards,
    learnerJourneyPlannerIcon,
    learnerJourneyPrimaryActions,
    learnerJourneySummaryIcon,
} from './learnerJourneyData';

export const DriverZoneLearnerJourneyPreview = () => {
    const SummaryIcon = learnerJourneySummaryIcon;
    const PlannerIcon = learnerJourneyPlannerIcon;

    return (
        <Card variant="summary">
            <CardContent className="grid gap-6 p-6 lg:grid-cols-[1.2fr_0.8fr]">
                <div className="space-y-5">
                    <div className="flex items-start gap-4">
                        <BgIcon icon={SummaryIcon} color="green" size="lg" />
                        <div className="space-y-2">
                            <p className="text-primary text-sm font-bold">
                                Nowy punkt startowy
                            </p>
                            <div className="space-y-2">
                                <h2 className="text-2xl font-bold text-balance">
                                    Droga do prawa jazdy
                                </h2>
                                <p className="text-muted-foreground max-w-3xl text-sm">
                                    Jeden uporządkowany proces od wyboru
                                    kategorii i formalności, przez szkołę oraz
                                    teorię, aż po egzamin i pierwsze jazdy po
                                    zdaniu. To główny lejek Strefy Kierowcy dla
                                    osób zaczynających kurs w Warszawie i
                                    okolicy.
                                </p>
                            </div>
                        </div>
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
                        {learnerJourneyPrimaryActions.slice(0, 2).map(
                            (action) => (
                                <Button
                                    key={action.href}
                                    asChild
                                    variant="outline"
                                >
                                    <Link href={action.href}>{action.label}</Link>
                                </Button>
                            ),
                        )}
                    </div>
                </div>

                <div className="space-y-3 rounded-xl border bg-background/70 p-4">
                    <div className="flex items-center gap-2">
                        <BgIcon icon={PlannerIcon} color="blue" size="sm" />
                        <h3 className="font-bold">Najbliższe kroki</h3>
                    </div>
                    <div className="space-y-3">
                        {learnerJourneyNextStepCards.map((step) => (
                            <Link
                                key={step.id}
                                href={step.primaryAction.href}
                                className="hover:bg-muted/70 flex gap-3 rounded-lg p-2 transition-colors"
                            >
                                <CheckCircle2
                                    className="text-primary mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span className="block space-y-1">
                                    <span className="block text-sm font-bold">
                                        {step.title}
                                    </span>
                                    <span className="text-muted-foreground block text-xs">
                                        {step.primaryAction.label}
                                    </span>
                                </span>
                            </Link>
                        ))}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
