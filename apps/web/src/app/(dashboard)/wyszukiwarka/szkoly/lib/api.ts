import 'server-only';

import { query, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawSchoolsSchema, type DrivingSchools } from './schemas';

const EMPTY_DRIVING_SCHOOLS: DrivingSchools = {
    items: [],
    totalCount: 0,
    locationWidened: false,
};

export const getDrivingSchools = async (
    params: QueryParams,
): Promise<DrivingSchools> => {
    return query(schoolsApiPaths.search.format(), rawSchoolsSchema, {
        params,
        fallback: EMPTY_DRIVING_SCHOOLS,
        fallbackStatuses: [401, 403, 404],
    });
};
