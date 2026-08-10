import type { Metadata } from 'next';
import Link from 'next/link';

import { Calculator } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZonePosts } from '../lib/api';
import { CareerComparisonTable } from './components/CareerComparisonTable';
import { CareerFeaturedSections } from './components/CareerFeaturedSections';
import { CareerGuideSummaryGrid } from './components/CareerGuideSummaryGrid';
import { CareerPathGrid } from './components/CareerPathGrid';
import { CareerQualificationSection } from './components/CareerQualificationSection';
import { FirstDriverJobNotice } from './components/FirstDriverJobNotice';
import { careerGuidePostQueries } from './components/careerGuideData';

export const metadata: Metadata = {
    title: 'Kariera kierowcy - Strefa kierowcy',
    description:
        'Przewodnik po ścieżkach zawodowych kierowcy, kwalifikacjach dodatkowych i pierwszej pracy za kierownicą.',
};

const DriverZoneCareerGuidePage = async () => {
    const careerMaterials = await getDriverZonePosts(
        careerGuidePostQueries.careerMaterials,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Kariera kierowcy"
                description="Przewodnik po ścieżkach zawodowych: od pierwszych dostaw po transport ciężki, kwalifikacje dodatkowe i pierwszą pracę jako kierowca."
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        icon={Calculator}
                    >
                        <Link
                            href={driverZoneRoutes.careerRequirementCalculator.format()}
                        >
                            Kalkulator celu
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <CareerGuideSummaryGrid />
            <CareerPathGrid />
            <CareerComparisonTable />
            <CareerQualificationSection />
            <CareerFeaturedSections careerMaterials={careerMaterials} />
            <FirstDriverJobNotice />
        </div>
    );
};

export default DriverZoneCareerGuidePage;
