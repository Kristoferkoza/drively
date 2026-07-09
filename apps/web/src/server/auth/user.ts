import 'server-only';

import { z } from 'zod';

import { mediaUploadLimitSchema } from '@/lib/media-upload-limits';

import { api } from '../api';
import { authApiPaths } from '../api-paths/auth';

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
    mediaLimits: z
        .object({
            avatar: mediaUploadLimitSchema,
        })
        .optional(),
    date_joined: z.string(),
});

export type CurrentUser = z.infer<typeof currentUserSchema>;

export const getCurrentUser = async (): Promise<CurrentUser | null> => {
    try {
        const response = await api.get(authApiPaths.me.format());
        if (!response.ok) return null;

        const raw = await response.json();
        return currentUserSchema.parse(raw);
    } catch (error) {
        console.error('[getCurrentUser] API error:', error);
        return null;
    }
};
