import { ShieldAlert } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneModerationQueue } from '../../components/DriverZoneModerationQueue';
import { DriverZonePagination } from '../../components/DriverZonePagination';
import { getDriverZoneModerationReports } from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';

const PAGE_DESCRIPTION =
    'Kolejka wpisów, które użytkownicy zgłosili do ponownej weryfikacji.';

interface DriverZoneModerationReportsPageProps {
    searchParams: Promise<SearchParams>;
}

const DriverZoneModerationReportsPage = async ({
    searchParams,
}: DriverZoneModerationReportsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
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

            <DriverZoneModerationQueue posts={reports.items} />
            <DriverZonePagination totalItems={reports.totalCount} />
        </div>
    );
};

export default DriverZoneModerationReportsPage;
