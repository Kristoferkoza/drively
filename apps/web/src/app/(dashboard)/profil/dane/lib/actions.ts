'use server';

import { api, currentUserSchema, getCurrentUser } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { toUserProfile } from '../../lib/profile';
import { userProfileSaveSchema } from './schemas';
import type { UserProfile, UserProfileInput } from './schemas';

/**
 * Loads the authenticated user's profile from the backend.
 */
export async function getUserProfileAction(): Promise<UserProfile | null> {
    const user = await getCurrentUser();
    return user ? toUserProfile(user) : null;
}

/**
 * Server Action: saves editable profile data in drively-backend.
 */
// Outside the mutation helper: the form renders the saved profile it answers
// with, and a failure is thrown for the dialog to show.
export async function saveUserProfileAction(
    next: UserProfileInput,
): Promise<UserProfile> {
    const parsed = userProfileSaveSchema.parse(next);

    const response = await api.patch(authApiPaths.me.format(), {
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        birthDate: parsed.birthDate,
        phone: parsed.phone,
    });

    if (!response.ok) {
        throw new Error('Failed to update user profile');
    }

    const raw = await response.json();
    return toUserProfile(currentUserSchema.parse(raw));
}
