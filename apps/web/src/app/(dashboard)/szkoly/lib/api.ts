import 'server-only';

import { cache } from 'react';

import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    pendingJoinRequestsSchema,
    schoolMembershipsSchema,
    type PendingJoinRequests,
    type SchoolMemberships,
} from './schemas';

// Cached per request: the school layout and its page both ask for the memberships, and
// `fetch` memoization cannot collapse them because every request carries a fresh
// correlation id (`server/correlation.ts`).
export const getSchoolMemberships = cache(
    async (): Promise<SchoolMemberships> =>
        query(schoolsApiPaths.memberships.format(), schoolMembershipsSchema, {
            fallback: [],
            fallbackStatuses: [403, 404],
        }),
);

// The picker screen used to show the empty "no schools" state
// while a submitted request was still pending, indistinguishable from never
// having asked at all.
export const getPendingJoinRequests =
    async (): Promise<PendingJoinRequests> => {
        return query(
            schoolsApiPaths.joinRequests.format(),
            pendingJoinRequestsSchema,
            {
                fallback: [],
                fallbackStatuses: [403, 404],
            },
        );
    };
