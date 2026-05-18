import { getInternalApiUrl } from '@/server';

import type { RegisterApiPayload } from './schemas';

const getRegisterUrl = (): string => {
    return new URL('/api/v1/auth/register/', getInternalApiUrl()).toString();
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
