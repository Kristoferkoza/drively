import 'server-only';

import { cache } from 'react';

import { z } from 'zod';

import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';

import { api } from '../api';
import { authApiPaths } from '../api-paths/auth';
import {
    TOO_MANY_REQUESTS_STATUS,
    readRetryAfterSeconds,
    redirectToRateLimitNotice,
} from '../rate-limit';

export const currentUserSchema = z.object({
    id: z.number(),
    uuid: z.uuid(),
    email: z.email(),
    firstName: z.string(),
    lastName: z.string(),
    birthDate: z.string().nullable().optional(),
    phone: z.string().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
    dataConfirmedAt: z.string().nullable().optional(),
    termsAcceptedAt: z.string().nullable().optional(),
    privacyAcceptedAt: z.string().nullable().optional(),
    emailVerifiedAt: z.string().nullable().optional(),
    pendingLegalDocuments: z.array(z.string()).optional().default([]),
    mediaLimits: z
        .object({
            avatar: mediaUploadLimitSchema,
        })
        .optional(),
    /** Whether this account may open the editorial queue (backend: is_staff). */
    isEditor: z.boolean().optional().default(false),
    /** Whether deleting the account asks for the current password (backend: has_usable_password). */
    hasPassword: z.boolean(),
    date_joined: z.string(),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

// `null` means exactly one thing: the backend said the caller is not
// authenticated. Collapsing every other failure into it told the dashboard layout
// logged out, so one backend outage signed everybody out.
//
// Cached per request: the layout, the page and several sections all ask who is
// signed in, and `fetch` memoization cannot collapse those calls here because
// every outgoing request carries a freshly minted correlation id, which makes
// each one a different cache key (`server/correlation.ts`).
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
    const response = await api.get(authApiPaths.me.format());
    if (response.status === 401 || response.status === 403) return null;
    // Checked here as well as in `query`, because the layout calls this before any
    // page fetch: a throttled session would otherwise reach the error boundary as
    // a crash, which is the screen the rate-limit notice replaces.
    if (response.status === TOO_MANY_REQUESTS_STATUS) {
        await redirectToRateLimitNotice(readRetryAfterSeconds(response));
    }
    if (!response.ok) {
        throw new Error(`CURRENT_USER_REQUEST_FAILED_${response.status}`);
    }

    const raw = await response.json();
    return currentUserSchema.parse(raw);
});

// For surfaces that only personalise themselves. A page anonymous visitors read
// must not go down with the backend, so every failure means treat them as a guest.
export const getCurrentUserOptional = async (): Promise<CurrentUser | null> => {
    try {
        return await getCurrentUser();
    } catch (error) {
        console.error('[getCurrentUserOptional] treating as guest:', error);
        return null;
    }
};
