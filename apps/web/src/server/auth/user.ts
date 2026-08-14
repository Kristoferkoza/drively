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

/**
 * The signed-in user, or null when nobody is signed in.
 *
 * `null` means exactly one thing: the backend said the caller is not
 * authenticated. Every other failure - the backend being down, a 5xx, a
 * payload that no longer matches the schema - is rethrown so it reaches the
 * route error boundary. Collapsing them all into `null` told the dashboard
 * layout "logged out", so a backend outage or one contract change signed
 * everybody out and sent them to /logowanie, where the login attempt then also
 * failed. An error page saying something went wrong is the honest answer.
 */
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

/**
 * The signed-in user where not knowing is an acceptable answer.
 *
 * For surfaces that only personalise themselves - the public landing page
 * redirecting a signed-in visitor to their dashboard, for instance. A page
 * anonymous visitors read must not go down with the backend, so here every
 * failure means "treat them as a guest".
 */
export const getCurrentUserOptional = async (): Promise<CurrentUser | null> => {
    try {
        return await getCurrentUser();
    } catch (error) {
        console.error('[getCurrentUserOptional] treating as guest:', error);
        return null;
    }
};
