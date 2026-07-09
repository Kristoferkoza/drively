import type { z } from 'zod';

import type { currentUserSchema } from '@/server';

import { userProfileSchema } from '../dane/lib/schemas';
import type { UserProfile } from '../dane/lib/schemas';

type CurrentUser = z.infer<typeof currentUserSchema>;

export const toUserProfile = (user: CurrentUser): UserProfile => {
    return userProfileSchema.parse({
        uuid: user.uuid,
        firstName: user.firstName,
        lastName: user.lastName,
        birthDate: user.birthDate ?? '',
        email: user.email,
        phone: user.phone ?? '',
        avatarUrl: user.avatarUrl ?? '',
        mediaLimits: user.mediaLimits ?? {
            avatar: {
                available: true,
                retryAfterSeconds: null,
                availableAt: null,
            },
        },
    });
};
