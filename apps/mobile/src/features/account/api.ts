import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// Subset of GET /api/v1/auth/me/ (backend UserSerializer) the account screens
// show. Zod ignores unknown keys, so the many other fields pass through
// harmlessly.
const userSchema = z.object({
    uuid: z.string(),
    email: z.string(),
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    birthDate: z.string().nullish(),
    phone: z.string().nullish(),
    avatarUrl: z.string().nullish(),
    emailVerifiedAt: z.string().nullish(),
    // Which documents this account still owes, and what version each document is
    // at right now. Optional so an older backend does not turn the app into an
    // error screen (L26-MOB-A04).
    pendingLegalDocuments: z.array(z.string()).optional().default([]),
    currentLegalVersions: z
        .record(z.string(), z.string())
        .optional()
        .default({}),
});

export type User = z.infer<typeof userSchema>;

export function fetchMe(): Promise<User> {
    return fetchValidated(userSchema, '/api/v1/auth/me/');
}

/**
 * Fields `PATCH /api/v1/auth/me/` accepts.
 *
 * E-mail is deliberately absent: the serializer marks it read-only because
 * changing it would orphan the verification state, and the web profile treats
 * it the same way.
 */
export interface UpdateMeInput {
    firstName: string;
    lastName: string;
    phone: string;
    /** ISO `YYYY-MM-DD`, or null to clear the date. */
    birthDate: string | null;
}

export async function updateMe(input: UpdateMeInput): Promise<User> {
    return userSchema.parse(
        await apiFetch<unknown>('/api/v1/auth/me/', {
            method: 'PATCH',
            body: input,
        }),
    );
}

// GET/PATCH /api/v1/auth/preferences/ (NotificationPreferencesSerializer).
const notificationPreferencesSchema = z.object({
    email: z.boolean(),
    push: z.boolean(),
    sms: z.boolean(),
    lessonReminders: z.boolean(),
    examReminders: z.boolean(),
    progressUpdates: z.boolean(),
    marketing: z.boolean(),
    showLearningSection: z.boolean(),
});

export type NotificationPreferences = z.infer<
    typeof notificationPreferencesSchema
>;

export function fetchNotificationPreferences(): Promise<NotificationPreferences> {
    return fetchValidated(
        notificationPreferencesSchema,
        '/api/v1/auth/preferences/',
    );
}

/**
 * The endpoint is a `RetrieveUpdateAPIView`, so a partial body is enough and
 * one toggle sends one field instead of echoing the whole object back.
 */
export async function updateNotificationPreferences(
    patch: Partial<NotificationPreferences>,
): Promise<NotificationPreferences> {
    return notificationPreferencesSchema.parse(
        await apiFetch<unknown>('/api/v1/auth/preferences/', {
            method: 'PATCH',
            body: patch,
        }),
    );
}

/**
 * Records the acceptance of documents read in the browser.
 *
 * `versions` carries what the backend said was current when the screen was
 * built, and the server refuses the call when that no longer matches. The app
 * never invents the number: it does not render the documents, so it has no way
 * to know it (L26-MOB-A04).
 */
export async function acceptLegalDocuments(
    documents: readonly string[],
    versions: Readonly<Record<string, string>>,
): Promise<User> {
    return userSchema.parse(
        await apiFetch<unknown>('/api/v1/auth/legal/accept/', {
            method: 'POST',
            body: {
                documents,
                versions: Object.fromEntries(
                    documents.map((document) => [document, versions[document]]),
                ),
            },
        }),
    );
}
