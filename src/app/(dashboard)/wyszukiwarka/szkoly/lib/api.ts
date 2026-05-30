import 'server-only';

import { query, type QueryParams } from '@/server';

import { rawSchoolsSchema, type DrivingSchools } from './schemas';

export const getDrivingSchools = async (
    params: QueryParams,
): Promise<DrivingSchools> => {
    return (
        (await query('/api/v1/schools/search/', rawSchoolsSchema, {
            params,
        })) ?? { items: [], totalCount: 0 }
    );
};
