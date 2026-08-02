import type { SearchParams } from 'nuqs/server';

import { DriverZoneFilters } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneFilters';
import { DriverZonePagination } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePagination';
import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import {
    buildDriverZoneListRequestParams,
    hasActiveDriverZoneListFilters,
} from '@/app/(dashboard)/strefa-kierowcy/components/list-page/driverZoneKindPageParams';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { loadDriverZoneSearchParams } from '@/app/(dashboard)/strefa-kierowcy/lib/searchParams';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

import {
    getPublicDriverZonePostFilterOptions,
    getPublicDriverZonePosts,
} from '../lib/api';
import { PublicGuideHeader } from './PublicGuideHeader';

interface PublicDriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

/**
 * A driver zone listing read without an account (L26-DZ-04 slice 2/3).
 *
 * The sibling of `DriverZoneKindPage`, not a flag on it. The two pages differ
 * in every part that is not the list itself: the fetchers (no cookies, so the
 * page stays ISR cacheable), the heading (no "back to the panel" for somebody
 * who has never seen one), and the header actions, which on the signed-in copy
 * are a subscription button that a guest cannot press. Filters, cards and
 * pagination are the same components, and that is the part worth sharing.
 */
export const PublicDriverZoneKindPage = async ({
    kind,
    searchParams,
}: PublicDriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const listSearchParams = await loadDriverZoneSearchParams(searchParams);
    const hasActiveFilters = hasActiveDriverZoneListFilters(listSearchParams);

    const [posts, filterOptions] = await Promise.all([
        getPublicDriverZonePosts(
            buildDriverZoneListRequestParams(section.kind, listSearchParams),
        ),
        getPublicDriverZonePostFilterOptions(section.kind),
    ]);

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title={section.title}
                description={section.detailsDescription}
            />

            {filterOptions && (
                <DriverZoneFilters kind={kind} filterOptions={filterOptions} />
            )}

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                showPersonalActions={false}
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
