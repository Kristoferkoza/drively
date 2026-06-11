import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZonePostFilterOptions, getDriverZonePosts } from '../lib/api';
import type { DriverZonePostKind } from '../lib/schemas';
import { loadDriverZoneSearchParams } from '../lib/searchParams';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZoneFilters } from './DriverZoneFilters';
import { DriverZoneModerationInfo } from './DriverZoneModerationInfo';
import { DriverZonePagination } from './DriverZonePagination';
import { DriverZoneSection } from './DriverZoneSection';
import { DriverZoneKindPageHeaderActions } from './list-page/DriverZoneKindPageHeaderActions';
import {
    buildDriverZoneListRequestParams,
    hasActiveDriverZoneListFilters,
} from './list-page/driverZoneKindPageParams';

interface DriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

export const DriverZoneKindPage = async ({
    kind,
    searchParams,
}: DriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const listSearchParams = await loadDriverZoneSearchParams(searchParams);
    const hasActiveFilters = hasActiveDriverZoneListFilters(listSearchParams);

    const [posts, filterOptions] = await Promise.all([
        getDriverZonePosts(
            buildDriverZoneListRequestParams(section.kind, listSearchParams),
        ),
        getDriverZonePostFilterOptions(section.kind),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={section.icon}
                title={section.title}
                description={section.detailsDescription}
                iconColor={section.color}
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <DriverZoneKindPageHeaderActions kind={kind} />
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <DriverZoneFilters kind={kind} filterOptions={filterOptions} />

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle={
                    hasActiveFilters
                        ? 'Brak wpisów pasujących do filtrów'
                        : section.emptyTitle
                }
                emptyDescription={
                    hasActiveFilters
                        ? 'Zmień kryteria wyszukiwania albo wyczyść filtry, żeby zobaczyć więcej wpisów.'
                        : section.emptyDescription
                }
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};
