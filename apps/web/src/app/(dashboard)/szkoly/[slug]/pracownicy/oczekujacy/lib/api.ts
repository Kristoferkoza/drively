import 'server-only';

import { queryRequired } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { pendingStaffSchema, type PendingStaffMember } from './schemas';

export const getPendingStaffRequests = async (
    schoolSlug: string,
): Promise<PendingStaffMember[]> => {
    return queryRequired(
        schoolsApiPaths.membershipJoinRequests.format({ schoolSlug }),
        pendingStaffSchema,
    );
};
