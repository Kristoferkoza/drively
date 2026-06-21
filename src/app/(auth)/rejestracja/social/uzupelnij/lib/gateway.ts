import 'server-only';

import { getInternalApiUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import type { SocialOnboardingApiPayload } from './schemas';

export const completeSocialOnboardingGateway = async (
    payload: SocialOnboardingApiPayload,
): Promise<Response> =>
    fetch(
        new URL(
            authApiPaths.socialOnboardingComplete.format(),
            getInternalApiUrl(),
        ).toString(),
        {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload),
            cache: 'no-store',
        },
    );
