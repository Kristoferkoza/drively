import { backendFetch } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import type { RegisterApiPayload } from './schemas';

export const registerGateway = (
    payload: RegisterApiPayload,
): Promise<Response> => {
    return backendFetch(authApiPaths.register.format(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
    });
};
