import { publicRoutes, searchRoutes } from '@/lib/routes';

import type { SchoolSearchCapabilities } from './capabilities';
import type { DrivingSchool } from './schemas';

interface SchoolHrefFilters {
    kategoria?: string | null;
    trybKursu?: string | null;
}

// The one place the surfaces address a school differently: the public catalogue
// uses the slugs Google indexes, the panel the uuid. A school with no slugs
// falls back to the panel address rather than building a broken public one.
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

export interface OfferHrefSchool {
    slug: string;
    citySlug: string;
}

/** The public catalogue nests the offer under its school, which is what makes the address indexable. */
export const buildOfferHref = (
    school: OfferHrefSchool,
    courseUuid: string,
    capabilities: SchoolSearchCapabilities,
): string =>
    capabilities.fetcher === 'public' && school.slug && school.citySlug
        ? publicRoutes.courseOffer.format({
              citySlug: school.citySlug,
              schoolSlug: school.slug,
              courseUuid,
          })
        : searchRoutes.course.format({ courseUuid });

/** Null on the public catalogue rather than a link to a route that does not exist there. */
export const buildSchoolReviewsHref = (
    schoolUuid: string,
    capabilities: SchoolSearchCapabilities,
): string | null =>
    capabilities.fetcher === 'public'
        ? null
        : searchRoutes.schoolReviews.format({ schoolUuid });
