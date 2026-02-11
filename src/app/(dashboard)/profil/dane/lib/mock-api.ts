import type z from 'zod';

import { exampleUserProfile } from './constants';
import { userProfileSchema } from './schemas';
import type { UserProfile } from './schemas';

type UserProfileInput = z.input<typeof userProfileSchema>;

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// In-memory mock "DB" (later replace with real API)
let mockProfile: UserProfile = exampleUserProfile;

/**
 * Mock: replace with a real fetch / server action later.
 */
export async function getUserProfileMock(): Promise<UserProfile> {
    await sleep(250);
    return mockProfile;
}

/**
 * Mock: validates input and returns saved profile (with computed fullName).
 * uuid is treated as immutable (must match current mockProfile uuid).
 */
export async function updateUserProfileMock(
    next: UserProfileInput,
): Promise<UserProfile> {
    await sleep(500);

    if (next.uuid !== mockProfile.uuid) {
        // Simulates server-side protection against changing identity fields.
        throw new Error('UUID cannot be changed');
    }

    const parsed = userProfileSchema.safeParse(next);
    if (!parsed.success) {
        throw new Error('Invalid profile payload');
    }

    mockProfile = parsed.data;
    return mockProfile;
}

/**
 * Mock: replace with an upload flow later.
 * Also updates the in-memory profile to behave more like a backend.
 */
export async function updateAvatarMock(): Promise<string> {
    await sleep(400);

    const newUrl = 'https://example.com/avatars/jan-kowalski-updated.png';
    mockProfile = { ...mockProfile, avatarUrl: newUrl };
    return newUrl;
}
