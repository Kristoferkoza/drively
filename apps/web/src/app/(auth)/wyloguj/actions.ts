'use server';

import {
    backendUrl,
    clearAuthCookies,
    getAccessToken,
    getRefreshToken,
} from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

const backendLogout = async () => {
    const access = await getAccessToken();
    const refresh = await getRefreshToken();

    if (!access || !refresh) return;

    await fetch(backendUrl(authApiPaths.logout.format()), {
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
