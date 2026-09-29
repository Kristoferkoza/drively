import { mockFetchJson } from '@/test';
import { firstCall } from '@/test/firstCall';

import { confirmEmailVerification } from './api';

/**
 * The pair carried by the link in the message.
 */

const lastRequest = () => {
    const [url, init] = firstCall(jest.mocked(globalThis.fetch));
    return {
        url: url as string,
        body: JSON.parse(init?.body as string) as Record<string, unknown>,
    };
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

        const [, init] = firstCall(jest.mocked(globalThis.fetch));
        expect(init?.headers).not.toHaveProperty('Authorization');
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
