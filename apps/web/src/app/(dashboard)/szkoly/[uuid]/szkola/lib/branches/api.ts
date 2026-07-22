import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { schoolBranchesSchema, type SchoolBranches } from './schemas';

export const getSchoolBranches = async (
    schoolUuid: string,
): Promise<SchoolBranches> =>
    query(
        schoolsApiPaths.membershipBranches.format({ schoolUuid }),
        schoolBranchesSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
