import 'server-only';

import { backendUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import type { SocialOnboardingApiPayload } from './schemas';

export const completeSocialOnboardingGateway = async (
    payload: SocialOnboardingApiPayload,
): Promise<Response> =>
    fetch(backendUrl(authApiPaths.socialOnboardingComplete.format()), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
    });
