import 'server-only';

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
    date_joined: z.string(),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

// `null` means exactly one thing: the backend said the caller is not
// authenticated. Every other failure is rethrown so it reaches the route error
// boundary. Collapsing them into `null` told the dashboard layout "logged out",
// so one backend outage signed everybody out and sent them to the login page,
// where the attempt then also failed.
export const getCurrentUser = async (): Promise<CurrentUser | null> => {
    const response = await api.get(authApiPaths.me.format());
    if (response.status === 401 || response.status === 403) return null;
    // Checked here as well as in `query`, because the dashboard layout calls this
    // before any page fetch runs: a throttled session would otherwise become
    // CURRENT_USER_REQUEST_FAILED_429 and reach the error boundary as a crash,
    // which is exactly the screen the rate-limit notice replaces.
    if (response.status === TOO_MANY_REQUESTS_STATUS) {
        redirectToRateLimitNotice(readRetryAfterSeconds(response));
    }
    if (!response.ok) {
        throw new Error(`CURRENT_USER_REQUEST_FAILED_${response.status}`);
    }

    const raw = await response.json();
    return currentUserSchema.parse(raw);
};

// For surfaces that only personalise themselves, such as the landing page
// redirecting a signed-in visitor to their dashboard. A page anonymous visitors
// read must not go down with the backend, so here every failure means "treat
// them as a guest".
export const getCurrentUserOptional = async (): Promise<CurrentUser | null> => {
    try {
        return await getCurrentUser();
    } catch (error) {
        console.error('[getCurrentUserOptional] treating as guest:', error);
        return null;
    }
};
