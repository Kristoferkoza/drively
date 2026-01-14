import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { parse as parseCookies } from 'set-cookie-parser';

import { loginGateway } from './gateway';

export class LoginUnauthorizedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LoginUnauthorizedError';
        Object.setPrototypeOf(this, LoginUnauthorizedError.prototype);
    }
}

export class LoginUnexpectedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'LoginUnexpectedError';
        Object.setPrototypeOf(this, LoginUnexpectedError.prototype);
    }
}

const handleCookies = async (response: Response) => {
    const setCookie = response.headers.getSetCookie();
    if (!setCookie.length) return;

    const cookiesParsed = parseCookies(setCookie);
    const cookieStore = await cookies();

    for (const cookie of cookiesParsed) {
        const { name, value, ...options } = cookie;

        cookieStore.set(name, value, {
            ...options,
            sameSite: options.sameSite?.toLowerCase() as
                | 'strict'
                | 'lax'
                | 'none'
                | undefined,
        });
    }
};

const handleRedirect = (response: Response) => {
    const location = response.headers.get('location');
    if (location) redirect(location);
};

export const loginService = async (email: string, password: string) => {
    let response: Response;
    try {
        response = await loginGateway(email, password);
    } catch (error) {
        console.error('[loginService] API error:', error);
        throw new LoginUnexpectedError(`${error}`);
    }

    if (response.status === 303) {
        await handleCookies(response);
        handleRedirect(response);
    }

    if (response.status === 401) {
        throw new LoginUnauthorizedError(`${response.status}`);
    }

    throw new LoginUnexpectedError(`${response.status}`);
};
