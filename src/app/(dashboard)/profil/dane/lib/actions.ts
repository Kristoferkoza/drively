'use server';

import type { z } from 'zod';

import { api, currentUserSchema, getCurrentUser } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { userProfileSchema } from './schemas';
import type { UserProfile, UserProfileInput } from './schemas';

type CurrentUser = z.infer<typeof currentUserSchema>;

const toUserProfile = (user: CurrentUser): UserProfile => {
    return userProfileSchema.parse({
        uuid: user.uuid,
        firstName: user.firstName,
        lastName: user.lastName,
        birthDate: user.birthDate ?? '',
        email: user.email,
        phone: user.phone ?? '',
        avatarUrl: user.avatarUrl ?? '',
    });
};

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
export async function saveUserProfileAction(
    next: UserProfileInput,
): Promise<UserProfile> {
    const parsed = userProfileSchema.parse(next);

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
