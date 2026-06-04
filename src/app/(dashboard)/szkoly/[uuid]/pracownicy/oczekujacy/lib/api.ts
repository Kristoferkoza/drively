import 'server-only';

import { api } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { pendingStaffSchema, type PendingStaffMember } from './schemas';

export const getPendingStaffRequests = async (
    schoolUuid: string,
): Promise<PendingStaffMember[]> => {
    const response = await api.get(
        schoolsApiPaths.membershipJoinRequests.format({ schoolUuid }),
    );

    if (!response.ok) {
        throw new Error('PENDING_STAFF_REQUESTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return pendingStaffSchema.parse(raw);
};
