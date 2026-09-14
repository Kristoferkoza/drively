import { redirect } from 'next/navigation';

import type { SearchParams } from 'nuqs/server';

import { DriverZoneFilters } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneFilters';
import {
    DriverZoneMaterialTabs,
    MATERIAL_LIST_PARAM,
    parseDriverZoneMaterialList,
} from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneMaterialTabs';
import { DriverZonePagination } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePagination';
import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import {
    buildDriverZoneListRequestParams,
    hasActiveDriverZoneListFilters,
} from '@/app/(dashboard)/strefa-kierowcy/components/list-page/driver-zone-kind-page-params';
import {
    getCompletedDriverZoneMaterials,
    getDriverZonePosts,
    getSavedDriverZoneMaterials,
} from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { loadDriverZoneSearchParams } from '@/app/(dashboard)/strefa-kierowcy/lib/searchParams';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { getCurrentUserOptional } from '@/server/auth/user';

import {
    getPublicDriverZonePostFilterOptions,
    getPublicDriverZonePosts,
} from '../lib/api';
import { PublicGuideHeader } from './PublicGuideHeader';
import { personalListLoginRedirectHref } from './personal-list-redirect';

interface PublicDriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

// A guest gets the catalogue; somebody signed in also gets their own two views of
// it, which used to be separate routes away from where the marking happens.
export const PublicDriverZoneKindPage = async ({
    kind,
    searchParams,
}: PublicDriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const resolvedSearchParams = await searchParams;
    const listSearchParams = await loadDriverZoneSearchParams(searchParams);
    const hasActiveFilters = hasActiveDriverZoneListFilters(listSearchParams);

    const viewer = await getCurrentUserOptional();
    const isMaterialCatalogue = kind === 'EDUCATIONAL_MATERIAL';
    const { [MATERIAL_LIST_PARAM]: requestedList } = resolvedSearchParams;

    // A guest cannot have a personal list, so the param used to be dropped and the
    // full catalogue rendered, with nothing telling a reader with an expired
    // session that these are not the items they had.
    const redirectHref = personalListLoginRedirectHref({
        viewer,
        isMaterialCatalogue,
        requestedList,
    });
    if (redirectHref) redirect(redirectHref);

    const activeList =
        viewer && isMaterialCatalogue
            ? parseDriverZoneMaterialList(requestedList)
            : 'all';

    const pagination = {
        limit: listSearchParams.limit,
        offset: listSearchParams.offset,
    };

    // The catalogue renders the same save buttons as the personal lists, so a
    // signed-in reader needs it fetched through the authenticated client, or every
    // card lies about being unsaved.
    const catalogueRequestParams = buildDriverZoneListRequestParams(
        section.kind,
        listSearchParams,
    );
    const [posts, filterOptions] = await Promise.all([
        activeList === 'saved'
            ? getSavedDriverZoneMaterials(pagination)
            : activeList === 'completed'
              ? getCompletedDriverZoneMaterials(pagination)
              : viewer
                ? getDriverZonePosts(catalogueRequestParams)
                : getPublicDriverZonePosts(catalogueRequestParams),
        getPublicDriverZonePostFilterOptions(section.kind),
    ]);

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title={section.title}
                description={section.detailsDescription}
            />

            {viewer && isMaterialCatalogue && (
                <DriverZoneMaterialTabs active={activeList} />
            )}

            {/* Filters belong to the catalogue: the personal lists are already
                a filter, and stacking two of them would let the learner build a
                query that quietly returns nothing. */}
            {filterOptions && activeList === 'all' && (
                <DriverZoneFilters kind={kind} filterOptions={filterOptions} />
            )}

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle={
                    activeList === 'saved'
                        ? 'Nie masz zapisanych materiałów'
                        : activeList === 'completed'
                          ? 'Nie masz przerobionych materiałów'
                          : hasActiveFilters
                            ? 'Brak wpisów pasujących do filtrów'
                            : section.emptyTitle
                }
                emptyDescription={
                    activeList === 'saved'
                        ? 'Zapisz materiał z katalogu, żeby wrócić do niego później.'
                        : activeList === 'completed'
                          ? 'Oznacz materiał jako przerobiony, żeby zobaczyć go na tej liście.'
                          : hasActiveFilters
                            ? 'Zmień kryteria wyszukiwania albo wyczyść filtry, żeby zobaczyć więcej wpisów.'
                            : section.emptyDescription
                }
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};
