import 'server-only';

import { query, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { publicQuery } from '@/server/public-api';

import type { SchoolSearchCapabilities } from './capabilities';
import {
    citiesSchema,
    rawSchoolsSchema,
    type DrivingSchools,
    type SearchCity,
} from './schemas';

const EMPTY_DRIVING_SCHOOLS: DrivingSchools = {
    items: [],
    totalCount: 0,
    locationWidened: false,
};

/**
 * One search call for both surfaces.
 *
 * The endpoint is the same (`PublicDrivingSchoolSearchView`); only the fetcher
 * differs, and it differs for a reason that is not about authorization. The
 * public one is cached for ISR and tolerates a prerender with no backend, the
 * authenticated one carries the session so a signed-in learner is measured as
 * themselves in the funnel. Neither may return null to the view: an empty
 * result set is a state the list knows how to render, `null` is not.
 */
export const getSchools = async (
    params: QueryParams,
    capabilities: SchoolSearchCapabilities,
): Promise<DrivingSchools> => {
    const path = schoolsApiPaths.search.format();

    if (capabilities.fetcher === 'public') {
        const page = await publicQuery(path, rawSchoolsSchema, { params });
        return page ?? EMPTY_DRIVING_SCHOOLS;
    }

    return query(path, rawSchoolsSchema, {
        params,
        fallback: EMPTY_DRIVING_SCHOOLS,
        fallbackStatuses: [401, 403, 404],
    });
};

/**
 * The city index, which both surfaces need: the public one to render the entry
 * list, the panel one to fill the location picker. Cities carry the centroid
 * the location filter uses, so this is part of search rather than a public-page
 * concern.
 *
 * Unlike the search above, this one never carries the session, on either
 * surface. A dictionary of cities is the same for everybody and none of it
 * feeds the funnel, so a token bought nothing here and cost a hard failure:
 * DRF authenticates before it checks permissions, so a stale bearer answers
 * 401 before `AllowAny` is ever consulted. The panel surface was the only
 * caller attaching one, which is why entering the search with a session that
 * had just aged out threw on a public endpoint. The `fallback: []` that was
 * meant to absorb it never ran, because absorbing a status needs
 * `fallbackStatuses` and none was given.
 */
export const getCities = async (): Promise<SearchCity[]> =>
    (await publicQuery(schoolsApiPaths.publicCities.format(), citiesSchema)) ??
    [];
