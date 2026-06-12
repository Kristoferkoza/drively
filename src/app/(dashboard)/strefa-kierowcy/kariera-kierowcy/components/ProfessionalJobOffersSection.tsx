import Link from 'next/link';

import { Button } from '@/components/ui/button';

import { DriverZoneSection } from '../../components/DriverZoneSection';
import type { DriverZonePostsResponse } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';
import { careerGuideJobFilterHrefs } from './careerGuideData';

interface ProfessionalJobOffersSectionProps {
    professionalJobOffers: DriverZonePostsResponse;
}

export const ProfessionalJobOffersSection = ({
    professionalJobOffers,
}: ProfessionalJobOffersSectionProps) => (
    <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">
                    Transport międzynarodowy i ciężki
                </h2>
                <p className="text-muted-foreground max-w-3xl text-sm">
                    Przykładowe ogłoszenia dla użytkowników, którzy myślą o
                    dalszej ścieżce po kategoriach C lub C+E.
                </p>
            </div>
            <Button
                asChild
                size="sm"
                variant="outline"
                className="w-full sm:w-auto"
            >
                <Link href={careerGuideJobFilterHrefs.internationalOffers}>
                    Więcej ofert
                </Link>
            </Button>
        </div>
        <DriverZoneSection
            section={getDriverZoneSectionByKind('JOB_OFFER')}
            posts={professionalJobOffers.items}
            showHeader={false}
            emptyTitle="Brak ofert międzynarodowych"
            emptyDescription="Oferty z trybem międzynarodowym pojawią się tutaj po publikacji."
        />
    </section>
);
