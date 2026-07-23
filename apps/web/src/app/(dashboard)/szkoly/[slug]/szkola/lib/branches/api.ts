import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { schoolBranchesSchema, type SchoolBranches } from './schemas';

export const getSchoolBranches = async (
    schoolSlug: string,
): Promise<SchoolBranches> =>
    query(
        schoolsApiPaths.membershipBranches.format({ schoolSlug }),
        schoolBranchesSchema,
        {
            fallback: [],
            fallbackStatuses: [401, 403, 404],
        },
    );
