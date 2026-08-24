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
} from '@/app/(dashboard)/strefa-kierowcy/components/list-page/driverZoneKindPageParams';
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
import { personalListLoginRedirectHref } from './personalListRedirect';

interface PublicDriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

/**
 * A driver zone listing, read with or without an account.
 *
 * A guest gets the catalogue. Somebody signed in also gets their own two views
 * of it, which used to be separate routes: the personal lists lived away from
 * the catalogue where the marking actually happens, so a learner had to leave
 * the list to change it and come back to see the change.
 */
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

    // QA-DESIGN-053: a guest cannot have a saved/completed list, so the param
    // used to be silently dropped and the full catalogue rendered instead,
    // with nothing telling a reader with an expired session that this is not
    // the four items they had. Send them to sign back in, the same way the
    // panel routes for these two lists already do.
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

    // QA-DESIGN-050: the catalogue itself renders the same save/complete
    // buttons as the personal lists above, so a signed-in reader needs it
    // fetched through the authenticated client too, or every card lies
    // about being unsaved.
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
