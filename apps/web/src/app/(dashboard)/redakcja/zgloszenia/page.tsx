import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { ForbiddenState } from '@/components/ForbiddenState';

import { DriverZoneModerationStats } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneModerationStats';
import { DriverZonePagination } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePagination';
import { DriverZoneSubmissionModerationQueue } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSubmissionModerationQueue';
import {
    getDriverZoneModerationStatsOrNotFound,
    getDriverZoneModerationSubmissions,
} from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import { loadDriverZoneSearchParams } from '@/app/(dashboard)/strefa-kierowcy/lib/searchParams';
import { driverZoneRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUserOptional } from '@/server/auth/user';

export const metadata = privatePageMetadata(
    'Moderacja zgłoszeń',
    'Sprawdzaj materiały i oferty czekające na decyzję przed publikacją w Strefie kierowcy.',
);
const PAGE_DESCRIPTION =
    'Kolejka nowych materiałów, które czekają na publikację albo odrzucenie.';

interface DriverZoneModerationSubmissionsPageProps {
    searchParams: Promise<SearchParams>;
}

const DriverZoneModerationSubmissionsPage = async ({
    searchParams,
}: DriverZoneModerationSubmissionsPageProps) => {
    // A refusal is not a missing page: without this check the learner who
    // guesses the address is told the screen does not exist, when the truth is
    // that it is not theirs.
    const viewer = await getCurrentUserOptional();
    if (!viewer?.isEditor) {
        return (
            <ForbiddenState
                titleAs="h1"
                title="Ta sekcja jest dla redakcji"
                description="Kolejka zgłoszeń do publikacji jest dostępna dla osób prowadzących redakcję aktualności prawnych."
            />
        );
    }

    const { limit, offset } = await loadDriverZoneSearchParams(searchParams);
    const stats = await getDriverZoneModerationStatsOrNotFound();
    const submissions = await getDriverZoneModerationSubmissions({
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Zgłoszenia do publikacji"
                description={PAGE_DESCRIPTION}
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            <DriverZoneModerationStats stats={stats} />

            <DriverZoneSubmissionModerationQueue posts={submissions.items} />
            <DriverZonePagination totalItems={submissions.totalCount} />
        </div>
    );
};

export default DriverZoneModerationSubmissionsPage;
