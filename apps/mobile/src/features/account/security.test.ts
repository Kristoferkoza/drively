import { canSubmitAccountDeletion } from './security';

describe('canSubmitAccountDeletion', () => {
    it('asks an account with a password for the phrase and the password', () => {
        const input = { confirmation: 'USUŃ KONTO', hasPassword: true };

        expect(
            canSubmitAccountDeletion({ ...input, currentPassword: '' }),
        ).toBe(false);
        expect(
            canSubmitAccountDeletion({ ...input, currentPassword: 'haslo123' }),
        ).toBe(true);
    });

    it('asks an account without a password for the phrase alone', () => {
        expect(
            canSubmitAccountDeletion({
                confirmation: 'USUŃ KONTO',
                currentPassword: '',
                hasPassword: false,
            }),
        ).toBe(true);
    });

    it('refuses anything but the exact phrase', () => {
        expect(
            canSubmitAccountDeletion({
                confirmation: 'usuń konto',
                currentPassword: 'haslo123',
                hasPassword: true,
            }),
        ).toBe(false);
    });
});
