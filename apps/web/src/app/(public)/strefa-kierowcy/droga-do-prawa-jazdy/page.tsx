import type { Metadata } from 'next';
import Link from 'next/link';

import { ArrowRight } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { LearnerJourneyChecklistPanel } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyChecklistPanel';
import { LearnerJourneyMetricGrid } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyMetricGrid';
import { LearnerJourneyStatusPanel } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyStatusPanel';
import { LearnerJourneyStepCard } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyStepCard';
import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyProfile,
    getLearnerJourneyStepStatus,
    learnerJourneyMetrics,
    learnerJourneyPrimaryActions,
    learnerJourneySteps,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyData';
import { getDriverZoneUserPreferences } from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import { driverZoneRoutes, searchRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

import { PublicGuideHeader } from '../components/PublicGuideHeader';

export const metadata: Metadata = publicPageMetadata({
    title: 'Droga do prawa jazdy - plan krok po kroku',
    description:
        'Uporządkowany plan zdobycia prawa jazdy: PKK, wybór szkoły, teoria, praktyka, egzamin i pierwsze kroki po zdaniu. Czytasz bez zakładania konta.',
    canonical: driverZoneRoutes.learnerJourney.format(),
});

const LearnerJourneyPage = async () => {
    /*
     * The plan is content and the position in it is personal, so the page
     * renders both halves and only one of them needs a person (L26-DZ-04).
     * A guest gets the whole route to a licence; somebody signed in also gets
     * where they are on it. Reading the session makes this page dynamic rather
     * than ISR, which is the price of not having two copies of the same plan.
     */
    const viewer = await getCurrentUserOptional();
    const preferences = viewer ? await getDriverZoneUserPreferences() : null;
    const learnerJourneyProfile = preferences
        ? getLearnerJourneyProfile(preferences)
        : null;
    const learnerJourneyChecklist = preferences
        ? getLearnerJourneyChecklist(
              preferences,
              learnerJourneyProfile!.activeStepId,
          )
        : null;
    const learnerJourneyChecklistSummary = learnerJourneyChecklist
        ? getLearnerJourneyChecklistSummary(learnerJourneyChecklist)
        : null;

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title="Droga do prawa jazdy"
                description="Plan dla osoby, która chce przejść cały proces od decyzji o kursie do pierwszych samodzielnych jazd po egzaminie."
                action={{
                    href: searchRoutes.schools.format(),
                    label: 'Szukaj szkół',
                }}
            />

            <LearnerJourneyMetricGrid metrics={learnerJourneyMetrics} />

            {learnerJourneyProfile && (
                <LearnerJourneyStatusPanel profile={learnerJourneyProfile} />
            )}

            {learnerJourneyChecklist && learnerJourneyChecklistSummary && (
                <LearnerJourneyChecklistPanel
                    items={learnerJourneyChecklist}
                    summary={learnerJourneyChecklistSummary}
                />
            )}

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary-text text-sm font-bold">
                        Jak korzystać z planu
                    </p>
                    <h2 className="text-xl font-bold">
                        Najpierw decyzja i formalności, potem szkoła, praktyka
                        oraz egzamin
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <p className="text-muted-foreground max-w-4xl text-sm">
                        Ta strona nie zastępuje szczegółowych modułów Drively.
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
                        Każdy krok prowadzi do konkretnej funkcji: preferencji,
                        wyszukiwarki szkół, materiałów albo modułu kursu.
                        Przechodź po kolei albo wskocz od razu do etapu, na
                        którym jesteś.
                    </p>
                </div>
                <div className="grid gap-4 lg:grid-cols-2">
                    {learnerJourneySteps.map((step) => (
                        <LearnerJourneyStepCard
                            key={step.id}
                            step={step}
                            status={getLearnerJourneyStepStatus(
                                step.id,
                                learnerJourneyProfile?.activeStepId ?? null,
                            )}
                        />
                    ))}
                </div>
            </section>
        </div>
    );
};

export default LearnerJourneyPage;
