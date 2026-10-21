'use server';

import { createMutationAction } from '@/lib/actions';
import { api, currentUserSchema, getCurrentUser } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';
import { readMutation } from '@/server/read-mutation';

import { toUserProfile } from '../../lib/profile';
import { userProfileSaveSchema } from './schemas';
import type {
    UserProfile,
    UserProfileInput,
    UserProfileSaveState,
} from './schemas';

const SAVE_FAILED_MESSAGE =
    'Nie udało się zapisać danych. Spróbuj ponownie za chwilę.';

/**
 * Loads the authenticated user's profile from the backend.
 */
export async function getUserProfileAction(): Promise<UserProfile | null> {
    const user = await getCurrentUser();
    return user ? toUserProfile(user) : null;
}

const saveUserProfile = async (input: UserProfileInput) =>
    readMutation(
        await api.patch(authApiPaths.me.format(), {
            firstName: input.firstName,
            lastName: input.lastName,
            birthDate: input.birthDate,
            phone: input.phone,
        }),
        {
            key: 'profile',
            parse: (raw) => toUserProfile(currentUserSchema.parse(raw)),
            fallbackMessage: SAVE_FAILED_MESSAGE,
            failureCode: 'USER_PROFILE_SAVE_FAILED',
        },
    );

// The saved profile rides back on the state, so the card shows what the backend kept.
export const saveUserProfileAction = createMutationAction<
    UserProfileInput,
    Awaited<ReturnType<typeof saveUserProfile>>,
    UserProfileSaveState
>({
    parse: (formData) => {
        const parsed = userProfileSaveSchema.safeParse({
            uuid: formData.get('uuid'),
            firstName: formData.get('firstName'),
            lastName: formData.get('lastName'),
            email: formData.get('email'),
            birthDate: formData.get('birthDate'),
            phone: formData.get('phone'),
        });
        return parsed.success
            ? { success: true, data: parsed.data }
            : { success: false };
    },
    mutate: saveUserProfile,
    isSuccess: (result) => Boolean(result.profile),
    success: ({ result }) => ({
        success: true,
        message: 'Dane zostały zapisane',
        profile: result.profile ?? undefined,
    }),
    failure: ({ result }) => ({
        success: false,
        message: result.errorMessage ?? SAVE_FAILED_MESSAGE,
    }),
    errorMessage: SAVE_FAILED_MESSAGE,
    logLabel: 'saveUserProfileAction',
});
