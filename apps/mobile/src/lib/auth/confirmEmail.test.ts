import { mockFetchJson } from '@/test';

import { confirmEmailVerification } from './api';

/**
 * L26-MOB-A01 slice 2/2: the pair carried by the link in the message.
 */

const lastRequest = () => {
    const [url, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
    return { url: String(url), body: JSON.parse(init.body as string) };
};

describe('confirmEmailVerification', () => {
    it('sends the uid and the token from the link', async () => {
        mockFetchJson(undefined, 204);

        await confirmEmailVerification('MQ', 'abc-123');

        const { url, body } = lastRequest();
        expect(url).toContain('/api/v1/auth/email/verification/confirm/');
        expect(body).toEqual({ uid: 'MQ', token: 'abc-123' });
    });

    it('goes out unauthenticated, because nobody is signed in yet', async () => {
        mockFetchJson(undefined, 204);

        await confirmEmailVerification('MQ', 'abc-123');

        const [, init] = (globalThis.fetch as jest.Mock).mock.calls[0];
        expect(init.headers).not.toHaveProperty('Authorization');
    });

    it('surfaces an expired link as an error the screen can name', async () => {
        mockFetchJson(
            {
                token: 'Link potwierdzający adres e-mail jest nieprawidłowy albo wygasł.',
            },
            400,
        );

        await expect(
            confirmEmailVerification('MQ', 'stale'),
        ).rejects.toMatchObject({ status: 400 });
    });
});
