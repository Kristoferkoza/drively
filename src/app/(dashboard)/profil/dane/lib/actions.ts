'use server';

import type z from 'zod';

import { updateAvatarMock, updateUserProfileMock } from './mock-api';
import type { userProfileSchema } from './schemas';
import type { UserProfile } from './schemas';

type UserProfileInput = z.input<typeof userProfileSchema>;

/**
 * Server Action: saves profile data (mock for now).
 */
export async function saveUserProfileAction(
    next: UserProfileInput,
): Promise<UserProfile> {
    return updateUserProfileMock(next);
}

/**
 * Server Action: updates avatar url (mock for now).
 */
export async function updateAvatarAction(): Promise<string> {
    return updateAvatarMock();
}
