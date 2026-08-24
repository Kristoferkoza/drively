import 'server-only';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    pendingJoinRequestsSchema,
    schoolMembershipsSchema,
    type PendingJoinRequests,
    type SchoolMemberships,
} from './schemas';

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

// QA-WEB-042: the picker screen used to show the empty "no schools" state
// while a submitted request was still pending, indistinguishable from never
// having asked at all.
export const getPendingJoinRequests =
    async (): Promise<PendingJoinRequests> => {
        return query(
            schoolsApiPaths.joinRequests.format(),
            pendingJoinRequestsSchema,
            {
                fallback: [],
                fallbackStatuses: [401, 403, 404],
            },
        );
    };
