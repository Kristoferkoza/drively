import type { Metadata } from 'next';

import { Lightbulb } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZoneJoinCta } from '../../components/PublicDriverZoneJoinCta';
import { PublicGuideHeader } from '../../components/PublicGuideHeader';
import { OdtjCoverageSection } from './components/OdtjCoverageSection';
import {
    HAZARD_TRAINING_LEAD,
    HAZARD_TRAINING_LEGAL_BASIS,
    hazardTrainingFacts,
    hazardTrainingPractice,
} from './components/hazard-training-content';

export const metadata: Metadata = publicPageMetadata({
    title: 'Szkolenie po 12 punktach w okresie próbnym - gdzie i za ile',
    description:
        'Kto musi odbyć praktyczne szkolenie w zakresie zagrożeń w ruchu drogowym, w jakim terminie, za ile i w którym ośrodku doskonalenia techniki jazdy. Mapa ośrodków w Polsce.',
    canonical: driverZoneRoutes.hazardTraining.format(),
});

const HazardTrainingPage = () => (
    <div className="space-y-6">
        <PublicGuideHeader
            title="Szkolenie po 12 punktach"
            description={HAZARD_TRAINING_LEAD}
            action={{
                href: driverZoneRoutes.probationPeriod.format(),
                label: 'Policz swój okres próbny',
            }}
        />

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hazardTrainingFacts.map((fact) => (
                <Card key={fact.title} className="h-full">
                    <CardHeader className="flex flex-row items-center gap-3">
                        <BgIcon icon={fact.icon} color={fact.color} />
                        <Heading level={2} size="sm">
                            {fact.title}
                        </Heading>
                    </CardHeader>
                    <CardContent>
                        <p className="text-muted-foreground text-sm leading-6">
                            {fact.description}
                        </p>
                    </CardContent>
                </Card>
            ))}
        </div>

        <OdtjCoverageSection />

        <Card variant="summary">
            <CardHeader className="space-y-2">
                <p className="text-primary-text text-sm font-bold">
                    Zanim zadzwonisz
                </p>
                <Heading level={2}>
                    Cztery rzeczy, których nie ma w wezwaniu ze starostwa
                </Heading>
            </CardHeader>
            <CardContent className="space-y-4">
                <ul className="space-y-3 text-sm leading-6">
                    {hazardTrainingPractice.map((item) => (
                        <li key={item} className="flex gap-2">
                            <Lightbulb
                                className="text-primary-text mt-1 size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{item}</span>
                        </li>
                    ))}
                </ul>

                <p className="text-muted-foreground text-xs">
                    {HAZARD_TRAINING_LEGAL_BASIS}
                </p>
            </CardContent>
        </Card>

        <PublicDriverZoneJoinCta
            returnTo={driverZoneRoutes.hazardTraining.format()}
        />
    </div>
);

export default HazardTrainingPage;
