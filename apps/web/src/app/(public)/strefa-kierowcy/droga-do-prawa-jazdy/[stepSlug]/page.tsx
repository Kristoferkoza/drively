import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ArrowRight, CheckCircle2, Lightbulb } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZoneJoinCta } from '../../components/PublicDriverZoneJoinCta';
import { PublicGuideHeader } from '../../components/PublicGuideHeader';
import {
    getLearnerJourneyStepGuide,
    learnerJourneyStepGuides,
    type LearnerJourneyStepGuideSection,
} from '../lib/stepGuides';

interface StepGuidePageProps {
    params: Promise<{ stepSlug: string }>;
}

export function generateStaticParams() {
    return learnerJourneyStepGuides.map((guide) => ({ stepSlug: guide.slug }));
}

export async function generateMetadata({
    params,
}: StepGuidePageProps): Promise<Metadata> {
    const { stepSlug } = await params;
    const guide = getLearnerJourneyStepGuide(stepSlug);
    if (!guide) return {};

    return publicPageMetadata({
        title: `${guide.title} - droga do prawa jazdy`,
        description: guide.lead,
        canonical: driverZoneRoutes.learnerJourneyStep.format({ stepSlug }),
    });
}

const GuideSection = ({
    section,
}: {
    section: LearnerJourneyStepGuideSection;
}) => (
    <Card className="h-full">
        <CardHeader>
            <h2 className="text-xl font-bold">{section.title}</h2>
        </CardHeader>
        <CardContent>
            <ul className="space-y-3 text-sm leading-6">
                {section.items.map((item) => (
                    <li key={item} className="flex gap-2">
                        <CheckCircle2
                            className="text-primary-text mt-1 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{item}</span>
                    </li>
                ))}
            </ul>
        </CardContent>
    </Card>
);

const StepGuidePage = async ({ params }: StepGuidePageProps) => {
    const { stepSlug } = await params;
    const guide = getLearnerJourneyStepGuide(stepSlug);

    if (!guide) notFound();

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title={guide.title}
                description={guide.lead}
                action={{
                    href: driverZoneRoutes.learnerJourney.format(),
                    label: 'Cała droga do prawa jazdy',
                }}
            />

            {/*
             * Three questions, always in this order (L26-DZ-05). Somebody reads
             * these one step after another, and a page that reshuffles its own
             * sections makes them hunt for the part they came back for.
             */}
            <div className="grid gap-4 lg:grid-cols-3">
                <GuideSection section={guide.now} />
                <GuideSection section={guide.needs} />
                <GuideSection section={guide.next} />
            </div>

            <Card variant="summary">
                <CardHeader className="space-y-2">
                    <p className="text-primary-text text-sm font-bold">
                        Z doświadczenia
                    </p>
                    <h2 className="text-xl font-bold">
                        Czego nie napisano w cenniku
                    </h2>
                </CardHeader>
                <CardContent className="space-y-4">
                    <ul className="space-y-3 text-sm leading-6">
                        {guide.tips.map((tip) => (
                            <li key={tip} className="flex gap-2">
                                <Lightbulb
                                    className="text-primary-text mt-1 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{tip}</span>
                            </li>
                        ))}
                    </ul>

                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={ArrowRight}
                        iconPosition="end"
                    >
                        <Link href={driverZoneRoutes.learnerJourney.format()}>
                            Wróć do planu
                        </Link>
                    </Button>
                </CardContent>
            </Card>

            <PublicDriverZoneJoinCta
                returnTo={driverZoneRoutes.learnerJourneyStep.format({
                    stepSlug,
                })}
            />
        </div>
    );
};

export default StepGuidePage;
