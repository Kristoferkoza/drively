import 'server-only';

import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import {
    socialOnboardingPreviewSchema,
    type SocialOnboardingPreview,
} from './schemas';

export const getSocialOnboardingPreview = async (
    token: string,
): Promise<SocialOnboardingPreview | null> => {
    let response: Response;
    try {
        response = await fetch(
            new URL(
                authApiPaths.socialOnboardingPreview.format(),
                getInternalApiUrl(),
            ).toString(),
            {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ token }),
                cache: 'no-store',
            },
        );
    } catch (error) {
        console.error('[getSocialOnboardingPreview] API error:', error);
        return null;
    }

    if (!response.ok) return null;

    const payload = await response.json().catch(() => null);
    const parsed = socialOnboardingPreviewSchema.safeParse(payload);
    if (!parsed.success) {
        console.error('[getSocialOnboardingPreview] invalid API payload');
        return null;
    }

    return parsed.data;
};
