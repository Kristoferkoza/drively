import 'server-only';

import { query, type QueryParams } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { rawSchoolsSchema, type DrivingSchools } from './schemas';

export const getDrivingSchools = async (
    params: QueryParams,
): Promise<DrivingSchools> => {
    return (
        (await query(schoolsApiPaths.search.format(), rawSchoolsSchema, {
            params,
        })) ?? { items: [], totalCount: 0 }
    );
};
