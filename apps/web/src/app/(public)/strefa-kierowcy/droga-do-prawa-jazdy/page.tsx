import type { Metadata } from 'next';

import { Heading } from '@/components/Heading';

import { LearnerJourneyStepCard } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyStepCard';
import { getLearnerJourneyCourseFacts } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learner-journey-course-facts';
import {
    getLearnerJourneyActiveStepId,
    getLearnerJourneyStepStatus,
    learnerJourneySteps,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learner-journey-data';
import { driverZoneRoutes, searchRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

import { PublicDriverZoneJoinCta } from '../components/PublicDriverZoneJoinCta';
import { PublicGuideHeader } from '../components/PublicGuideHeader';

export const metadata: Metadata = publicPageMetadata({
    title: 'Droga do prawa jazdy - plan krok po kroku',
    description:
        'Uporządkowany plan zdobycia prawa jazdy: PKK, wybór szkoły, teoria, praktyka, egzamin i pierwsze kroki po zdaniu. Czytasz bez zakładania konta.',
    canonical: driverZoneRoutes.learnerJourney.format(),
});

const LearnerJourneyPage = async () => {
    /* The plan is content and the position in it is personal, so reading the
       session makes this page dynamic rather than ISR, which is the price of not
       keeping two copies of the same plan. */
    const viewer = await getCurrentUserOptional();
    const courseFacts = viewer ? await getLearnerJourneyCourseFacts() : null;
    const activeStepId = viewer
        ? getLearnerJourneyActiveStepId(courseFacts)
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

            <section className="space-y-4">
                <div className="space-y-1">
                    <Heading level={2}>Plan krok po kroku</Heading>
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
                                activeStepId,
                            )}
                        />
                    ))}
                </div>
            </section>

            <PublicDriverZoneJoinCta
                returnTo={driverZoneRoutes.learnerJourney.format()}
            />
        </div>
    );
};

export default LearnerJourneyPage;
