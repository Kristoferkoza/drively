import { getInternalApiUrl } from '@/server';

const API_URL = getInternalApiUrl();
const LOGIN_URL = `${API_URL}/api/v1/auth/login`;

export const loginGateway = (
    email: string,
    password: string,
): Promise<Response> => {
    return fetch(LOGIN_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        redirect: 'manual',
    });
};
