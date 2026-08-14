import type { Metadata } from 'next';

import { LearnerJourneyStepCard } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/LearnerJourneyStepCard';
import { getLearnerJourneyCourseFacts } from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyCourseFacts';
import {
    getLearnerJourneyActiveStepId,
    getLearnerJourneyStepStatus,
    learnerJourneySteps,
} from '@/app/(dashboard)/strefa-kierowcy/components/learner-journey/learnerJourneyData';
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
    /*
     * The plan is content and the position in it is personal, so the page
     * renders both halves and only one of them needs a person (L26-DZ-04).
     * A guest gets the whole route to a licence; somebody signed in also gets
     * where they are on it. Reading the session makes this page dynamic rather
     * than ISR, which is the price of not having two copies of the same plan.
     */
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
