// src/app/(auth)/rejestracja/lib/service.ts
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';

import { parse as parseCookies } from 'set-cookie-parser';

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

const tryReadMessage = async (response: Response) => {
    try {
        const data = await response.json();
        return (data?.message || data?.detail || data?.error || null) as
            | string
            | null;
    } catch {
        return null;
    }
};

export const registerService = async (payload: RegisterApiPayload) => {
    let response: Response;

    try {
        response = await registerGateway(payload);
    } catch (error) {
        console.error('[registerService] API error:', error);
        throw new RegisterUnexpectedError('Nie udało się połączyć z serwerem');
    }

    if (response.status === 303) {
        await handleCookies(response);
        handleRedirect(response);
    }

    if (response.status === 409 || response.status === 400) {
        const msg = await tryReadMessage(response);
        throw new RegisterConflictError(
            msg ?? 'Nieprawidłowe dane lub konto już istnieje',
        );
    }

    if (response.ok) return;

    throw new RegisterUnexpectedError(`Błąd serwera: ${response.status}`);
};
