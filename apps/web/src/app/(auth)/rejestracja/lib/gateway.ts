import { backendUrl } from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

import type { RegisterApiPayload } from './schemas';

const getRegisterUrl = (): string => {
    return backendUrl(authApiPaths.register.format());
};

export const registerGateway = (
    payload: RegisterApiPayload,
): Promise<Response> => {
    return fetch(getRegisterUrl(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        cache: 'no-store',
    });
};
