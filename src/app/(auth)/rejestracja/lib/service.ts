import { redirect } from 'next/navigation';

import { parseApiErrorMessage } from '@/lib/api-errors';
import { rememberNextPath } from '@/lib/auth/remembered-next-path';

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

const REGISTER_CONFLICT_MESSAGE = 'Nieprawidłowe dane lub konto już istnieje';

export const registerService = async (
    payload: RegisterApiPayload,
    nextPath: string | null = null,
) => {
    let response: Response;

    try {
        response = await registerGateway(payload);
    } catch (error) {
        console.error('[registerService] API error:', error);
        throw new RegisterUnexpectedError('Nie udało się połączyć z serwerem');
    }

    if (response.status === 201) {
        await rememberNextPath(nextPath);

        const searchParams = new URLSearchParams({ email: payload.email });
        if (nextPath) searchParams.set('next', nextPath);

        redirect(`/sprawdz-email?${searchParams.toString()}`);
    }

    if (response.status === 409 || response.status === 400) {
        throw new RegisterConflictError(
            await parseApiErrorMessage(response, REGISTER_CONFLICT_MESSAGE),
        );
    }

    throw new RegisterUnexpectedError(`Błąd serwera: ${response.status}`);
};
