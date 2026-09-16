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

// Cached per request: a panel route renders the school layout and the page that
// sits in it, and both ask which schools this person works at. `fetch`
// memoization cannot collapse those calls, because every outgoing request
// carries a freshly minted correlation id (`server/correlation.ts`), so each one
// is a different cache key.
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
