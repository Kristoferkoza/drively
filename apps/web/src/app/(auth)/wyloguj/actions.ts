'use server';

import {
    clearAuthCookies,
    getAccessToken,
    getInternalApiUrl,
    getRefreshToken,
} from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

const getLogoutUrl = (): string => {
    return new URL(
        authApiPaths.logout.format(),
        getInternalApiUrl(),
    ).toString();
};

const backendLogout = async () => {
    const access = await getAccessToken();
    const refresh = await getRefreshToken();

    if (!access || !refresh) return;

    await fetch(getLogoutUrl(), {
        method: 'POST',
        headers: {
            Authorization: `Bearer ${access}`,
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh }),
        cache: 'no-store',
    }).catch((error) => {
        console.error('[logout] API error:', error);
    });
};

export const logout = async () => {
    await backendLogout();
    await clearAuthCookies();
};
