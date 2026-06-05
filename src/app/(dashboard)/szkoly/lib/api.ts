import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { schoolMembershipsSchema, type SchoolMemberships } from './schemas';

export const getSchoolMemberships = async (): Promise<SchoolMemberships> => {
    return query(
        schoolsApiPaths.memberships.format(),
        schoolMembershipsSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
};
