import 'server-only';

import { api } from '@/server';

import { pendingStaffSchema, type PendingStaffMember } from './schemas';

export const getPendingStaffRequests = async (
    schoolUuid: string,
): Promise<PendingStaffMember[]> => {
    const response = await api.get(
        `/api/v1/schools/memberships/${schoolUuid}/join-requests/`,
    );

    if (!response.ok) {
        throw new Error('PENDING_STAFF_REQUESTS_FETCH_FAILED');
    }

    const raw = await response.json();
    return pendingStaffSchema.parse(raw);
};
