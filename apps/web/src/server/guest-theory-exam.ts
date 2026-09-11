import 'server-only';

import { cookies } from 'next/headers';

import { theoryApiPaths } from './api-paths/theory';
import { getAccessToken } from './auth';
import { backendFetch } from './backend-fetch';

interface ClaimGuestTheoryExamSessionsOptions {
    accessToken?: string | null;
    cookieHeader?: string | null;
}

const getRequestCookieHeader = async (
    explicitCookieHeader?: string | null,
): Promise<string> => {
    if (explicitCookieHeader) return explicitCookieHeader;

    const cookieStore = await cookies();
    return cookieStore.toString();
};

export const claimGuestTheoryExamSessions = async ({
    accessToken,
    cookieHeader,
}: ClaimGuestTheoryExamSessionsOptions = {}): Promise<number> => {
    const access = accessToken ?? (await getAccessToken());
    if (!access) return 0;

    const forwardedCookieHeader = await getRequestCookieHeader(cookieHeader);
    if (!forwardedCookieHeader) return 0;

    try {
        const response = await backendFetch(
            theoryApiPaths.publicExamSessionClaim.format(),
            {
                method: 'POST',
                headers: {
                    Accept: 'application/json',
                    Authorization: `Bearer ${access}`,
                    Cookie: forwardedCookieHeader,
                },
                cache: 'no-store',
            },
        );

        if (!response.ok) {
            console.error(
                '[claimGuestTheoryExamSessions] API request failed:',
                response.status,
            );
            return 0;
        }

        const payload = (await response.json().catch(() => null)) as {
            claimedCount?: unknown;
        } | null;

        return typeof payload?.claimedCount === 'number'
            ? payload.claimedCount
            : 0;
    } catch (error) {
        console.error('[claimGuestTheoryExamSessions] API error:', error);
        return 0;
    }
};
