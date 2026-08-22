import { publicRoutes, searchRoutes } from '@/lib/routes';

import type { SchoolSearchCapabilities } from './capabilities';
import type { DrivingSchool } from './schemas';

interface SchoolHrefFilters {
    kategoria?: string | null;
    trybKursu?: string | null;
}

/**
 * Where a result card points, which is the one place the two surfaces address
 * the same school differently: the public catalogue uses the slugs Google
 * indexes, the panel uses the uuid.
 *
 * A school with no slugs falls back to the panel address rather than building a
 * broken public one. That case should not exist - the search serializer always
 * sends both - so the fallback is a guard, not a supported route.
 */
export const buildSchoolHref = (
    school: DrivingSchool,
    capabilities: SchoolSearchCapabilities,
    filters: SchoolHrefFilters = {},
): string => {
    const params = new URLSearchParams();
    if (filters.kategoria) params.set('kategoria', filters.kategoria);
    if (filters.trybKursu) params.set('trybKursu', filters.trybKursu);
    const query = params.toString();

    const path =
        capabilities.fetcher === 'public' && school.slug && school.citySlug
            ? publicRoutes.school.format({
                  citySlug: school.citySlug,
                  schoolSlug: school.slug,
              })
            : searchRoutes.school.format({ schoolUuid: school.uuid });

    return query ? `${path}?${query}` : path;
};
