import 'server-only';

import { z } from 'zod';

import { authApiPaths } from '../api-paths/auth';
import { getInternalApiUrl } from '../env';
import { getRefreshToken, setAuthCookies, type AuthTokens } from './tokens';

const authTokenSchema = z.object({
    access: z.string().min(1),
    refresh: z.string().min(1).optional(),
});

interface RefreshAuthTokensOptions {
    persist?: boolean;
}

const getAuthUrl = (path: string): string => {
    return new URL(path, getInternalApiUrl()).toString();
};

export const requestAuthTokens = async (
    email: string,
    password: string,
): Promise<Response> => {
    return fetch(getAuthUrl(authApiPaths.token.format()), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
        cache: 'no-store',
    });
};

export const requestTokenRefresh = async (
    refresh: string,
): Promise<Response> => {
    return fetch(getAuthUrl(authApiPaths.tokenRefresh.format()), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh }),
        cache: 'no-store',
    });
};

export const readAuthTokens = async (
    response: Response,
): Promise<AuthTokens> => {
    const raw = await response.json();
    return authTokenSchema.parse(raw);
};

export const getRefreshedAuthTokens = async (
    refresh: string,
): Promise<AuthTokens | null> => {
    try {
        const response = await requestTokenRefresh(refresh);
        if (!response.ok) return null;

        return await readAuthTokens(response);
    } catch (error) {
        console.error('[getRefreshedAuthTokens] API error:', error);
        return null;
    }
};

export const refreshAuthTokens = async ({
    persist = true,
}: RefreshAuthTokensOptions = {}): Promise<string | null> => {
    const refresh = await getRefreshToken();
    if (!refresh) return null;

    const tokens = await getRefreshedAuthTokens(refresh);
    if (!tokens) return null;

    if (persist) {
        try {
            await setAuthCookies({
                access: tokens.access,
                refresh: tokens.refresh,
            });
        } catch (error) {
            console.error('[refreshAuthTokens] Cookie update skipped:', error);
        }
    }

    return tokens.access;
};
