import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowRight, GraduationCap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { driverZoneRoutes, searchRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { LearnerJourneyChecklistPanel } from '../components/learner-journey/LearnerJourneyChecklistPanel';
import { LearnerJourneyMetricGrid } from '../components/learner-journey/LearnerJourneyMetricGrid';
import { LearnerJourneyStatusPanel } from '../components/learner-journey/LearnerJourneyStatusPanel';
import { LearnerJourneyStepCard } from '../components/learner-journey/LearnerJourneyStepCard';
import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyProfile,
    getLearnerJourneyStepStatus,
    learnerJourneyMetrics,
    learnerJourneyPrimaryActions,
    learnerJourneySteps,
} from '../components/learner-journey/learnerJourneyData';
import { getDriverZoneUserPreferences } from '../lib/api';

export const metadata: Metadata = {
    title: 'Droga do prawa jazdy - Strefa kierowcy',
    description:
        'Uporządkowany plan zdobycia prawa jazdy: preferencje, PKK, wybór szkoły, teoria, praktyka, egzamin i pierwsze kroki po zdaniu.',
};

export default async function LearnerJourneyPage() {
    const preferences = await getDriverZoneUserPreferences();
    const learnerJourneyProfile = getLearnerJourneyProfile(preferences);
    const learnerJourneyChecklist = getLearnerJourneyChecklist(
        preferences,
        learnerJourneyProfile.activeStepId,
    );
    const learnerJourneyChecklistSummary = getLearnerJourneyChecklistSummary(
        learnerJourneyChecklist,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={GraduationCap}
                title="Droga do prawa jazdy"
                description="Plan dla osoby, która chce przejść cały proces od decyzji o kursie do pierwszych samodzielnych jazd po egzaminie."
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link href={searchRoutes.schools.format()}>
                            Szukaj szkół
                        </Link>
                    </Button>
                    <Button asChild size="sm">
                        <Link href={driverZoneRoutes.tools.format()}>
                            Narzędzia kursanta
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <LearnerJourneyMetricGrid metrics={learnerJourneyMetrics} />

            <LearnerJourneyStatusPanel profile={learnerJourneyProfile} />

            <LearnerJourneyChecklistPanel
                items={learnerJourneyChecklist}
                summary={learnerJourneyChecklistSummary}
            />

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary text-sm font-bold">
                        Jak korzystać z planu
                    </p>
                    <h2 className="text-xl font-bold">
                        Najpierw decyzja i formalności, potem szkoła, praktyka
                        oraz egzamin
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground max-w-4xl text-sm">
                        Ta strona nie zastępuje szczegółowych modułów Drivingo.
                        Łączy je w jedną ścieżkę, żeby kandydat nie musiał
                        zgadywać, od którego widoku zacząć i co powinno być
                        następnym krokiem.
                    </p>
                    <div className="flex flex-wrap gap-2">
                        {learnerJourneyPrimaryActions.map((action) => (
                            <Button
                                key={action.href}
                                asChild
                                size="sm"
                                variant="outline"
                            >
                                <Link href={action.href}>
                                    {action.label}
                                    <ArrowRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <section className="space-y-4">
                <div className="space-y-1">
                    <h2 className="text-xl font-bold">Plan krok po kroku</h2>
                    <p className="text-muted-foreground max-w-3xl text-sm">
                        Każdy krok prowadzi do istniejącej funkcji Strefy
                        Kierowcy, wyszukiwarki szkół albo modułu kursu. Dzięki
                        temu hub przestaje być listą dodatków, a zaczyna
                        prowadzić użytkownika przez cały proces.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    {learnerJourneySteps.map((step) => (
                        <LearnerJourneyStepCard
                            key={step.id}
                            step={step}
                            status={getLearnerJourneyStepStatus(
                                step.id,
                                learnerJourneyProfile.activeStepId,
                            )}
                        />
                    ))}
                </div>
            </section>
        </div>
    );
}
