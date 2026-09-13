import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import {
    clearRememberedNextPath,
    rememberNextPath,
} from '@/lib/auth/remembered-next-path';
import { appendQueryString, authRoutes, dashboardRoutes } from '@/lib/routes';
import { readAuthTokens, requestAuthTokens, setAuthCookies } from '@/server';
import { claimGuestTheoryExamSessions } from '@/server/guest-theory-exam';

export class LoginUnauthorizedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LoginUnauthorizedError';
        Object.setPrototypeOf(this, LoginUnauthorizedError.prototype);
    }
}

class LoginUnexpectedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LoginUnexpectedError';
        Object.setPrototypeOf(this, LoginUnexpectedError.prototype);
    }
}

export class LoginRateLimitedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LoginRateLimitedError';
        Object.setPrototypeOf(this, LoginRateLimitedError.prototype);
    }
}

const readJson = async (
    response: Response,
): Promise<Record<string, unknown>> => {
    try {
        return (await response.json()) as Record<string, unknown>;
    } catch {
        return {};
    }
};

const isEmailNotVerifiedResponse = (data: Record<string, unknown>): boolean => {
    if (data.code === 'email_not_verified') return true;

    const detail = data.detail;
    if (typeof detail !== 'object' || detail === null || !('code' in detail)) {
        return false;
    }

    return (detail as Record<string, unknown>).code === 'email_not_verified';
};

export const loginService = async (
    email: string,
    password: string,
    nextPath: string | null = null,
) => {
    let response: Response;
    const userAgent = (await headers()).get('user-agent');

    try {
        response = await requestAuthTokens(email, password, userAgent);
    } catch (error) {
        console.error('[loginService] API error:', error);
        const message = error instanceof Error ? error.message : String(error);
        throw new LoginUnexpectedError(message);
    }

    if (response.status === 200) {
        const tokens = await readAuthTokens(response);
        await setAuthCookies(tokens);
        await claimGuestTheoryExamSessions({ accessToken: tokens.access });
        await clearRememberedNextPath();
        redirect(nextPath ?? dashboardRoutes.home.format());
    }

    if (
        response.status === 400 ||
        response.status === 401 ||
        response.status === 403
    ) {
        const data = await readJson(response);
        if (isEmailNotVerifiedResponse(data)) {
            await rememberNextPath(nextPath);

            const searchParams = new URLSearchParams({ email });
            if (nextPath) searchParams.set('next', nextPath);

            redirect(
                appendQueryString(authRoutes.checkEmail.format(), searchParams),
            );
        }

        throw new LoginUnauthorizedError(`${response.status}`);
    }

    // A throttled login is a known state with a known remedy (wait), not the
    // generic "unexpected server error" the final throw would report.
    if (response.status === 429) {
        throw new LoginRateLimitedError(`${response.status}`);
    }

    throw new LoginUnexpectedError(`${response.status}`);
};
