import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson } from '@/test';

import { register, requestEmailVerification } from './api';

/**
 * L26-MOB-A01: the two calls made by somebody who has no account yet.
 */

const VALUES = {
    firstName: 'Jan',
    lastName: 'Kowalski',
    birthDate: '2000-05-17',
    email: '  Jan@Przyklad.PL ',
    phone: '+48 600 100 200',
    password: 'BardzoDlugieHaslo1',
    confirmPassword: 'BardzoDlugieHaslo1',
    confirmData: true,
    acceptTerms: true,
    acceptPrivacy: true,
};

const lastRequestBody = () => {
    const [, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
    return JSON.parse(init.body as string);
};

describe('register', () => {
    it('never sends the repeated password, which the backend does not know', async () => {
        mockFetchJson({ id: 1 }, 201);

        await register(VALUES);

        expect(lastRequestBody()).not.toHaveProperty('confirmPassword');
    });

    it('normalises the address the same way the backend stores it', async () => {
        mockFetchJson({ id: 1 }, 201);

        await register(VALUES);

        expect(lastRequestBody().email).toBe('jan@przyklad.pl');
    });

    it('goes out without a token even when one is stored', async () => {
        // Somebody signing a second account up on a borrowed phone would
        // otherwise register while carrying the previous owner's session.
        await saveTokens('access-1', 'refresh-1');
        mockFetchJson({ id: 1 }, 201);

        await register(VALUES);

        const [, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
        expect(init.headers).not.toHaveProperty('Authorization');
    });

    it('surfaces the taken address with its field, not as a generic failure', async () => {
        mockFetchJson(
            { email: ['Użytkownik z tym adresem e-mail już istnieje.'] },
            400,
        );

        await expect(register(VALUES)).rejects.toMatchObject({
            status: 400,
            data: { email: ['Użytkownik z tym adresem e-mail już istnieje.'] },
        });
    });
});

describe('requestEmailVerification', () => {
    it('asks for the message with a normalised address', async () => {
        mockFetchJson({ detail: 'ok' });

        await requestEmailVerification(' Jan@Przyklad.PL ');

        expect(lastRequestBody()).toEqual({ email: 'jan@przyklad.pl' });
    });
});
