'use server';

import {
    backendFetch,
    clearAuthCookies,
    getAccessToken,
    getRefreshToken,
} from '@/server';
import { authApiPaths } from '@/server/api-paths/auth';

const backendLogout = async () => {
    const access = await getAccessToken();
    const refresh = await getRefreshToken();

    if (!access || !refresh) return;

    await backendFetch(authApiPaths.logout.format(), {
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

// Outside the mutation helper: signing out clears the cookies and ends in a
// redirect, so there is no state to answer with.
export const logout = async () => {
    await backendLogout();
    await clearAuthCookies();
};
