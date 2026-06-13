import type { Metadata } from 'next';
import Link from 'next/link';

import { Calculator, Route } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationInfo } from '../components/DriverZoneModerationInfo';
import { getDriverZonePosts } from '../lib/api';
import { CareerComparisonTable } from './components/CareerComparisonTable';
import { CareerFeaturedSections } from './components/CareerFeaturedSections';
import { CareerGuideSummaryGrid } from './components/CareerGuideSummaryGrid';
import { CareerPathGrid } from './components/CareerPathGrid';
import { CareerQualificationSection } from './components/CareerQualificationSection';
import { FirstDriverJobNotice } from './components/FirstDriverJobNotice';
import { ProfessionalJobOffersSection } from './components/ProfessionalJobOffersSection';
import { careerGuidePostQueries } from './components/careerGuideData';

export const metadata: Metadata = {
    title: 'Kariera kierowcy - Strefa kierowcy',
    description:
        'Przewodnik po ścieżkach zawodowych kierowcy, kwalifikacjach dodatkowych i pierwszej pracy za kierownicą.',
};

export default async function DriverZoneCareerGuidePage() {
    const [careerMaterials, professionalJobOffers, entryJobOffers] =
        await Promise.all([
            getDriverZonePosts(careerGuidePostQueries.careerMaterials),
            getDriverZonePosts(careerGuidePostQueries.professionalJobOffers),
            getDriverZonePosts(careerGuidePostQueries.entryJobOffers),
        ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Route}
                title="Kariera kierowcy"
                description="Przewodnik po ścieżkach zawodowych: od pierwszych dostaw po transport ciężki, kwalifikacje dodatkowe i pierwszą pracę jako kierowca."
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={
                                driverZoneRoutes.careerRequirementCalculator.format()
                            }
                        >
                            <Calculator
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Kalkulator celu
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link href={driverZoneRoutes.jobOffers.format()}>
                            Przeglądaj oferty
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <CareerGuideSummaryGrid />
            <CareerPathGrid />
            <CareerComparisonTable />
            <CareerQualificationSection />
            <CareerFeaturedSections
                careerMaterials={careerMaterials}
                entryJobOffers={entryJobOffers}
            />
            <ProfessionalJobOffersSection
                professionalJobOffers={professionalJobOffers}
            />
            <FirstDriverJobNotice />
        </div>
    );
}
