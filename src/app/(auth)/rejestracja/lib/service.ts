import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { parse as parseCookies } from 'set-cookie-parser';

import { registerGateway } from './gateway';
import type { RegisterFormValues } from './schemas';

export class RegisterConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RegisterConflictError';
        Object.setPrototypeOf(this, RegisterConflictError.prototype);
    }
}

export class RegisterUnexpectedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RegisterUnexpectedError';
        Object.setPrototypeOf(this, RegisterUnexpectedError.prototype);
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

export const registerService = async (payload: RegisterFormValues) => {
    let response: Response;

    try {
        response = await registerGateway(payload);
    } catch (error) {
        console.error('[registerService] API error:', error);
        throw new RegisterUnexpectedError(`${error}`);
    }

    if (response.status === 303) {
        await handleCookies(response);
        handleRedirect(response);
    }

    if (response.status === 409) {
        throw new RegisterConflictError(`${response.status}`);
    }

    if (response.status === 400) {
        throw new RegisterConflictError(`${response.status}`);
    }

    throw new RegisterUnexpectedError(`${response.status}`);
};
