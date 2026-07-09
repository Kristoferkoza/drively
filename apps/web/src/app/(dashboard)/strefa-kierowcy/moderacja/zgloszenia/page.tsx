import Link from 'next/link';

import { ShieldAlert } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZoneModerationQueue } from '../../components/DriverZoneModerationQueue';
import { DriverZoneModerationStats } from '../../components/DriverZoneModerationStats';
import { DriverZonePagination } from '../../components/DriverZonePagination';
import {
    getDriverZoneModerationReports,
    getDriverZoneModerationStatsOrNotFound,
} from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';

export const metadata = privatePageMetadata(
    'Zgłoszenia treści',
    'Obsługuj zgłoszenia użytkowników i dbaj o jakość treści w Strefie kierowcy.',
);
const PAGE_DESCRIPTION =
    'Kolejka wpisów, które użytkownicy zgłosili do ponownej weryfikacji.';

interface DriverZoneModerationReportsPageProps {
    searchParams: Promise<SearchParams>;
}

const DriverZoneModerationReportsPage = async ({
    searchParams,
}: DriverZoneModerationReportsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const stats = await getDriverZoneModerationStatsOrNotFound();
    const reports = await getDriverZoneModerationReports({ limit, offset });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ShieldAlert}
                title="Zgłoszenia treści"
                description={PAGE_DESCRIPTION}
                iconColor="red"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            <DriverZoneModerationStats stats={stats} />

            <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                    <Link
                        href={driverZoneRoutes.moderationSubmissions.format()}
                    >
                        Zobacz zgłoszenia do publikacji
                    </Link>
                </Button>
            </div>

            <DriverZoneModerationQueue posts={reports.items} />
            <DriverZonePagination totalItems={reports.totalCount} />
        </div>
    );
};

export default DriverZoneModerationReportsPage;
