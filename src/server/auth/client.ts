import 'server-only';

import { z } from 'zod';

import { getInternalApiUrl } from '../env';
import { getRefreshToken, setAuthCookies, type AuthTokens } from './tokens';

const authTokenSchema = z.object({
    access: z.string().min(1),
    refresh: z.string().min(1).optional(),
});

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const requestAuthTokens = async (
    email: string,
    password: string,
): Promise<Response> => {
    return fetch(getAuthUrl('/api/v1/auth/token/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
    });
};

export const readAuthTokens = async (response: Response): Promise<AuthTokens> => {
    const raw = await response.json();
    return authTokenSchema.parse(raw);
};

export const refreshAuthTokens = async (): Promise<string | null> => {
    const refresh = await getRefreshToken();
    if (!refresh) return null;

    const response = await fetch(getAuthUrl('/api/v1/auth/token/refresh/'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
        cache: 'no-store',
    });

    if (!response.ok) return null;

    const tokens = await readAuthTokens(response);
    await setAuthCookies({ access: tokens.access, refresh: tokens.refresh });

    return tokens.access;
};
