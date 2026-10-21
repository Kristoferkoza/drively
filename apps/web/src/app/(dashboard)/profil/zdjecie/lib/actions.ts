'use server';

import { throwApiErrorResponse } from '@/lib/api-errors';
import type {
    MediaUploadLimit,
    MediaUploadResult,
} from '@/lib/media-upload-limits';
import { api, currentUserSchema } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import { toUserProfile } from '../../lib/profile';

/**
 * Server Action: uploads and replaces the authenticated user's avatar.
 */
// Outside the mutation helper, like the school's own media actions: these
// throw so the caller can keep the previous picture on screen.
export async function uploadUserAvatarAction(
    formData: FormData,
): Promise<MediaUploadResult> {
    const response = await api.postForm(authApiPaths.avatar.format(), formData);

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się zaktualizować zdjęcia profilowego. Spróbuj ponownie za chwilę.',
        );
    }

    const raw: unknown = await response.json();
    const profile = toUserProfile(currentUserSchema.parse(raw));
    return {
        imageUrl: profile.avatarUrl,
        uploadLimit: profile.mediaLimits.avatar,
    };
}

/**
 * Server Action: deletes the authenticated user's avatar.
 */
export async function deleteUserAvatarAction(): Promise<
    MediaUploadLimit | undefined
> {
    const response = await api.del(authApiPaths.avatar.format());

    if (!response.ok) {
        await throwApiErrorResponse(
            response,
            'Nie udało się usunąć zdjęcia profilowego. Spróbuj ponownie za chwilę.',
        );
    }

    const raw: unknown = await response.json();
    return toUserProfile(currentUserSchema.parse(raw)).mediaLimits.avatar;
}
