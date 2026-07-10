import { z } from 'zod';

import { apiFetch } from '@/lib/api/client';

// Subset of GET /api/v1/auth/me/ (backend UserSerializer) the account screen shows.
// Zod ignores unknown keys, so the many other fields pass through harmlessly.
export const userSchema = z.object({
    uuid: z.string(),
    email: z.string(),
    firstName: z.string().nullish(),
    lastName: z.string().nullish(),
    phone: z.string().nullish(),
    avatarUrl: z.string().nullish(),
    emailVerifiedAt: z.string().nullish(),
});

export type User = z.infer<typeof userSchema>;

export function fetchMe(): Promise<User> {
    return apiFetch('/api/v1/auth/me/').then((data) => userSchema.parse(data));
}
