import Link from 'next/link';

import { ClipboardList, Plus } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZoneMySubmissions } from '../components/DriverZoneMySubmissions';
import { DriverZonePagination } from '../components/DriverZonePagination';
import { getDriverZoneMySubmissions } from '../lib/api';
import { loadDriverZoneSearchParams } from '../lib/searchParams';

export const metadata = privatePageMetadata(
    'Moje zgłoszenia',
    'Śledź status materiałów i ofert pracy, które zgłaszasz do Strefy kierowcy.',
);
interface DriverZoneMySubmissionsPageProps {
    searchParams: Promise<SearchParams>;
}

const DriverZoneMySubmissionsPage = async ({
    searchParams,
}: DriverZoneMySubmissionsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const submissions = await getDriverZoneMySubmissions({ limit, offset });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Moje zgłoszenia"
                description="Sprawdzaj status materiałów i ofert pracy przesłanych do moderacji w Strefie kierowcy. Przy odrzuceniu zobaczysz powód oraz notatkę moderatora."
                iconColor="blue"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.educationalMaterialSubmission.format()}
                        >
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zgłoś materiał
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link
                            href={driverZoneRoutes.jobOfferSubmission.format()}
                        >
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zgłoś ofertę
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

            <DriverZoneMySubmissions submissions={submissions.items} />
            <DriverZonePagination totalItems={submissions.totalCount} />
        </div>
    );
};

export default DriverZoneMySubmissionsPage;
