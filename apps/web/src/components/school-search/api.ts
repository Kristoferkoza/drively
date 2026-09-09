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

// One search call for both surfaces; only the fetcher differs. The public one
// is cached for ISR and tolerates a prerender with no backend, the
// authenticated one carries the session so a signed-in learner is measured as
// themselves in the funnel. Neither may return null to the view: an empty
// result set is a state the list renders, `null` is not.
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

// The city index, needed by the public entry list and by the panel's location
// picker; cities carry the centroid the location filter uses. Unlike the search
// above it never carries the session: DRF authenticates before it checks
// permissions, so a stale bearer answers 401 before `AllowAny` is consulted,
// which is how entering the search with an aged-out session threw here.
export const getCities = async (): Promise<SearchCity[]> =>
    (await publicQuery(schoolsApiPaths.publicCities.format(), citiesSchema)) ??
    [];
