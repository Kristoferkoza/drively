import { z } from 'zod';

import { apiFetch, fetchValidated } from '@/lib/api/client';

// Subset of GET /api/v1/auth/me/ (backend UserSerializer) the account screens
// show. Zod ignores unknown keys, so the many other fields pass through
// harmlessly.
export const userSchema = z.object({
    uuid: z.string(),
    email: z.string(),
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    birthDate: z.string().nullish(),
    phone: z.string().nullish(),
    avatarUrl: z.string().nullish(),
    emailVerifiedAt: z.string().nullish(),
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
export const notificationPreferencesSchema = z.object({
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
