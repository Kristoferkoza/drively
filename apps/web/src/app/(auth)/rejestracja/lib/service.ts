import { redirect } from 'next/navigation';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { rememberNextPath } from '@/lib/auth/remembered-next-path';
import { appendQueryString, authRoutes } from '@/lib/routes';

import { registerGateway } from './gateway';
import type { RegisterApiPayload } from './schemas';

export class RegisterConflictError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RegisterConflictError';
        Object.setPrototypeOf(this, RegisterConflictError.prototype);
    }
}

class RegisterUnexpectedError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RegisterUnexpectedError';
        Object.setPrototypeOf(this, RegisterUnexpectedError.prototype);
    }
}

/** The account was not created because its verification e-mail could not be sent. */
export class RegisterUnavailableError extends Error {
    constructor(message: string) {
        super(message);
        this.name = 'RegisterUnavailableError';
        Object.setPrototypeOf(this, RegisterUnavailableError.prototype);
    }
}

const REGISTER_CONFLICT_MESSAGE = 'Nieprawidłowe dane lub konto już istnieje';
const REGISTER_UNAVAILABLE_MESSAGE =
    'Nie udało się wysłać wiadomości na podany adres. Spróbuj ponownie za kilka minut.';

export const registerService = async (
    payload: RegisterApiPayload,
    nextPath: string | null = null,
) => {
    let response: Response;

    try {
        response = await registerGateway(payload);
    } catch (error) {
        console.error('[registerService] API error:', error);
        throw new RegisterUnexpectedError('Registration request failed');
    }

    if (response.status === 201) {
        await rememberNextPath(nextPath);

        const searchParams = new URLSearchParams({ email: payload.email });
        if (nextPath) searchParams.set('next', nextPath);

        redirect(
            appendQueryString(authRoutes.checkEmail.format(), searchParams),
        );
    }

    // No account was created, so this is a "try again", not a "you did
    // something wrong" and not a generic server error either.
    if (response.status === 503) {
        throw new RegisterUnavailableError(
            await parseApiErrorMessage(response, REGISTER_UNAVAILABLE_MESSAGE),
        );
    }

    if (response.status === 409 || response.status === 400) {
        throw new RegisterConflictError(
            await parseApiErrorMessage(response, REGISTER_CONFLICT_MESSAGE),
        );
    }

    throw new RegisterUnexpectedError(
        `Registration answered ${response.status}`,
    );
};
