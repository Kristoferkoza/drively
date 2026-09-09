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

// One search call for both surfaces, only the fetcher differs. Neither may
// return null to the view: an empty result set is a state the list renders,
// `null` is not.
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

// Never carries the session: DRF authenticates before it checks permissions, so
// a stale bearer answers 401 before `AllowAny` is consulted, which is how an
// aged-out session threw on entering the search.
export const getCities = async (): Promise<SearchCity[]> =>
    (await publicQuery(schoolsApiPaths.publicCities.format(), citiesSchema)) ??
    [];
