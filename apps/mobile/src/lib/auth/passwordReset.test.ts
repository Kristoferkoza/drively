import { mockFetchJson } from '@/test';
import { firstCall } from '@/test/firstCall';

import { confirmPasswordReset, requestPasswordReset } from './api';
import { passwordResetConfirmSchema } from './schemas';

/** Recovering access from the phone, by the deep link mechanism that confirms an address. */

const lastRequest = () => {
    const [url, init] = firstCall(jest.mocked(globalThis.fetch));
    return {
        url: url as string,
        body: JSON.parse(init?.body as string) as Record<string, unknown>,
    };
};

describe('requestPasswordReset', () => {
    it('normalises the address the same way the account stores it', async () => {
        mockFetchJson({ detail: 'ok' });

        await requestPasswordReset(' Jan@Przyklad.PL ');

        const { url, body } = lastRequest();
        expect(url).toContain('/api/v1/auth/password/reset/request/');
        expect(body).toEqual({ email: 'jan@przyklad.pl' });
    });
});

describe('confirmPasswordReset', () => {
    it('sends the pair from the link together with both passwords', async () => {
        mockFetchJson({ detail: 'ok' });

        await confirmPasswordReset({
            uid: 'MQ',
            token: 'abc-123',
            newPassword: 'BardzoDlugieHaslo1',
            confirmPassword: 'BardzoDlugieHaslo1',
        });

        const { url, body } = lastRequest();
        expect(url).toContain('/api/v1/auth/password/reset/confirm/');
        expect(body).toEqual({
            uid: 'MQ',
            token: 'abc-123',
            newPassword: 'BardzoDlugieHaslo1',
            confirmPassword: 'BardzoDlugieHaslo1',
        });
    });

    it('goes out unauthenticated: nobody can sign in yet, that is the point', async () => {
        mockFetchJson({ detail: 'ok' });

        await confirmPasswordReset({
            uid: 'MQ',
            token: 'abc-123',
            newPassword: 'BardzoDlugieHaslo1',
            confirmPassword: 'BardzoDlugieHaslo1',
        });

        const [, init] = firstCall(jest.mocked(globalThis.fetch));
        expect(init?.headers).not.toHaveProperty('Authorization');
    });

    it('carries an expired link back with the field the screen reads', async () => {
        mockFetchJson(
            { token: 'Link resetowania hasła jest nieprawidłowy albo wygasł.' },
            400,
        );

        await expect(
            confirmPasswordReset({
                uid: 'MQ',
                token: 'stale',
                newPassword: 'BardzoDlugieHaslo1',
                confirmPassword: 'BardzoDlugieHaslo1',
            }),
        ).rejects.toMatchObject({
            status: 400,
            data: {
                token: 'Link resetowania hasła jest nieprawidłowy albo wygasł.',
            },
        });
    });
});

describe('passwordResetConfirmSchema', () => {
    it('holds the new password to the same length as registration', () => {
        const result = passwordResetConfirmSchema.safeParse({
            newPassword: 'Krotkie1',
            confirmPassword: 'Krotkie1',
        });

        expect(result.success).toBe(false);
    });

    it('puts the mismatch on the second field, where it is fixed', () => {
        const result = passwordResetConfirmSchema.safeParse({
            newPassword: 'BardzoDlugieHaslo1',
            confirmPassword: 'InneDlugieHaslo12',
        });

        expect(
            result.success
                ? null
                : result.error.issues.find(
                      (issue) => issue.path[0] === 'confirmPassword',
                  )?.message,
        ).toBe('Hasła nie są zgodne');
    });
});
