import { redirect } from 'next/navigation';

import { readAuthTokens, setAuthCookies } from '@/server';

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

export const loginService = async (email: string, password: string) => {
    let response: Response;

    try {
        response = await loginGateway(email, password);
    } catch (error) {
        console.error('[loginService] API error:', error);
        throw new LoginUnexpectedError(`${error}`);
    }

    if (response.status === 200) {
        const tokens = await readAuthTokens(response);
        await setAuthCookies(tokens);
        redirect('/strona-glowna');
    }

    if (response.status === 400 || response.status === 401) {
        throw new LoginUnauthorizedError(`${response.status}`);
    }

    throw new LoginUnexpectedError(`${response.status}`);
};
