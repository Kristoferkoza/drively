import Link from 'next/link';

import { ClipboardCheck } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZoneModerationStats } from '../../components/DriverZoneModerationStats';
import { DriverZonePagination } from '../../components/DriverZonePagination';
import { DriverZoneSubmissionModerationQueue } from '../../components/DriverZoneSubmissionModerationQueue';
import {
    getDriverZoneModerationStatsOrNotFound,
    getDriverZoneModerationSubmissions,
} from '../../lib/api';
import { loadDriverZoneSearchParams } from '../../lib/searchParams';

export const metadata = privatePageMetadata(
    'Moderacja zgłoszeń',
    'Sprawdzaj materiały i oferty czekające na decyzję przed publikacją w Strefie kierowcy.',
);
const PAGE_DESCRIPTION =
    'Kolejka nowych materiałów i ofert pracy, które czekają na publikację albo odrzucenie.';

interface DriverZoneModerationSubmissionsPageProps {
    searchParams: Promise<SearchParams>;
}

const DriverZoneModerationSubmissionsPage = async ({
    searchParams,
}: DriverZoneModerationSubmissionsPageProps) => {
    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const stats = await getDriverZoneModerationStatsOrNotFound();
    const submissions = await getDriverZoneModerationSubmissions({
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardCheck}
                title="Zgłoszenia do publikacji"
                description={PAGE_DESCRIPTION}
                iconColor="green"
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            <DriverZoneModerationStats stats={stats} />

            <div className="flex flex-wrap gap-2">
                <Button asChild variant="outline" size="sm">
                    <Link href={driverZoneRoutes.moderationReports.format()}>
                        Zobacz zgłoszenia użytkowników
                    </Link>
                </Button>
            </div>

            <DriverZoneSubmissionModerationQueue posts={submissions.items} />
            <DriverZonePagination totalItems={submissions.totalCount} />
        </div>
    );
};

export default DriverZoneModerationSubmissionsPage;
