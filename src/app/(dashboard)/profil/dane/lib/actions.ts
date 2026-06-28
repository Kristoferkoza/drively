'use server';

import type { z } from 'zod';

import { throwApiErrorResponse } from '@/lib/api-errors';
import { api, currentUserSchema, getCurrentUser } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { userProfileSaveSchema, userProfileSchema } from './schemas';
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

/**
 * Server Action: uploads and replaces the authenticated user's avatar.
 */
export async function uploadUserAvatarAction(
    formData: FormData,
): Promise<string> {
    const response = await api.postForm(authApiPaths.avatar.format(), formData);

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować zdjęcia profilowego.',
        );
    }

    const raw = await response.json();
    return toUserProfile(currentUserSchema.parse(raw)).avatarUrl;
}

/**
 * Server Action: deletes the authenticated user's avatar.
 */
export async function deleteUserAvatarAction(): Promise<void> {
    const response = await api.del(authApiPaths.avatar.format());

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć zdjęcia profilowego.',
        );
    }
}
