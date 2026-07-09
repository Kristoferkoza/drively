import Link from 'next/link';

import { BriefcaseBusiness } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePagination } from '../../components/DriverZonePagination';
import { DriverZoneSection } from '../../components/DriverZoneSection';
import { getSavedDriverZoneJobOffers } from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';
import { getDriverZoneSectionByKind } from '../../lib/utils';

export const metadata = privatePageMetadata(
    'Zapisane oferty pracy',
    'Wróć do ofert pracy zapisanych podczas przeglądania Strefy kierowcy.',
);
interface SavedJobOffersPageProps {
    searchParams: Promise<SearchParams>;
}

const SavedJobOffersPage = async ({
    searchParams,
}: SavedJobOffersPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const section = getDriverZoneSectionByKind('JOB_OFFER');
    const posts = await getSavedDriverZoneJobOffers({ limit, offset });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BriefcaseBusiness}
                title="Zapisane oferty pracy"
                description="Oferty, do których chcesz wrócić później. Wygasłe albo wycofane ogłoszenia nie pojawiają się na tej liście."
                iconColor="green"
                backLinkHref={driverZoneRoutes.jobOffers.format()}
                backLinkText="Wróć do ofert pracy"
            >
                <Button asChild size="sm" variant="outline">
                    <Link href={driverZoneRoutes.jobOffers.format()}>
                        Przeglądaj oferty
                    </Link>
                </Button>
            </DashboardHeader>

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle="Brak zapisanych ofert"
                emptyDescription="Zapisz ofertę z listy albo szczegółów ogłoszenia, żeby szybko wrócić do niej później."
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};

export default SavedJobOffersPage;
