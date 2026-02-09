import { getInternalApiUrl } from '@/server';

import type { RegisterApiPayload } from './schemas';

const API_URL = getInternalApiUrl();
const REGISTER_URL = `${API_URL}/api/v1/auth/register`;

export const registerGateway = (
    payload: RegisterApiPayload,
): Promise<Response> => {
    return fetch(REGISTER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        redirect: 'manual',
    });
};
