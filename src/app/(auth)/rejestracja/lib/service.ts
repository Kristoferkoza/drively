import { redirect } from 'next/navigation';

import { readAuthTokens, requestAuthTokens, setAuthCookies } from '@/server';

import { registerGateway } from './gateway';
import type { RegisterApiPayload } from './schemas';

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

const tryReadMessage = async (response: Response) => {
    try {
        const data = await response.json();
        const directMessage = data?.message || data?.detail || data?.error;
        if (typeof directMessage === 'string') return directMessage;

        if (data && typeof data === 'object') {
            const firstError = Object.values(data).find((value) => {
                return (
                    typeof value === 'string' ||
                    (Array.isArray(value) && typeof value[0] === 'string')
                );
            });

            if (typeof firstError === 'string') return firstError;
            if (Array.isArray(firstError)) return firstError[0];
        }

        return null;
    } catch {
        return null;
    }
};

const loginRegisteredUser = async (email: string, password: string) => {
    const response = await requestAuthTokens(email, password);
    if (!response.ok) {
        throw new RegisterUnexpectedError(
            `Nie udało się zalogować po rejestracji: ${response.status}`,
        );
    }

    const tokens = await readAuthTokens(response);
    await setAuthCookies(tokens);
};

export const registerService = async (payload: RegisterApiPayload) => {
    let response: Response;

    try {
        response = await registerGateway(payload);
    } catch (error) {
        console.error('[registerService] API error:', error);
        throw new RegisterUnexpectedError('Nie udało się połączyć z serwerem');
    }

    if (response.status === 201) {
        await loginRegisteredUser(payload.email, payload.password);
        redirect('/strona-glowna');
    }

    if (response.status === 409 || response.status === 400) {
        const msg = await tryReadMessage(response);
        throw new RegisterConflictError(
            msg ?? 'Nieprawidłowe dane lub konto już istnieje',
        );
    }

    throw new RegisterUnexpectedError(`Błąd serwera: ${response.status}`);
};
