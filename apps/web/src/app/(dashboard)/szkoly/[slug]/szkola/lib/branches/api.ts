import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    schoolBranchSchema,
    schoolBranchesSchema,
    type SchoolBranch,
    type SchoolBranches,
} from './schemas';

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

/** A 404 is null so the page can call `notFound()`: filtering the list loses that distinction. */
export const getSchoolBranch = async (
    schoolSlug: string,
    branchUuid: string,
): Promise<SchoolBranch | null> =>
    query(
        schoolsApiPaths.membershipBranchDetail.format({
            schoolSlug,
            branchUuid,
        }),
        schoolBranchSchema,
        { nullableStatuses: [401, 403, 404] },
    );
