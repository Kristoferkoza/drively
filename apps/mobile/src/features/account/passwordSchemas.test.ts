import { changePasswordSchema } from './passwordSchemas';

const valid = {
    currentPassword: 'StareHaslo123!',
    newPassword: 'NoweHaslo123!',
    confirmPassword: 'NoweHaslo123!',
};

describe('change password form', () => {
    it('accepts a distinct, confirmed new password', () => {
        expect(changePasswordSchema.safeParse(valid).success).toBe(true);
    });

    it('points the mismatch at the field the user has to fix', () => {
        const result = changePasswordSchema.safeParse({
            ...valid,
            confirmPassword: 'CosInnego123!',
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['confirmPassword']);
    });

    it('refuses a "change" that changes nothing', () => {
        // The backend accepts it, so without this the user would log every
        // other device out and gain no security at all.
        const result = changePasswordSchema.safeParse({
            currentPassword: 'StareHaslo123!',
            newPassword: 'StareHaslo123!',
            confirmPassword: 'StareHaslo123!',
        });

        expect(result.success).toBe(false);
        expect(result.error?.issues[0]?.path).toEqual(['newPassword']);
    });

    it('requires the current password', () => {
        expect(
            changePasswordSchema.safeParse({ ...valid, currentPassword: '' })
                .success,
        ).toBe(false);
    });

    it('uses the same floor as the backend, so a rejected password never leaves the phone', () => {
        // Django's MinimumLengthValidator is set to 10; a lower client floor
        // would send a password the server is bound to refuse.
        const nine = 'Dziewiec1!';
        expect(nine).toHaveLength(10);

        expect(
            changePasswordSchema.safeParse({
                ...valid,
                newPassword: 'Krotkie1!',
                confirmPassword: 'Krotkie1!',
            }).success,
        ).toBe(false);
        expect(
            changePasswordSchema.safeParse({
                ...valid,
                newPassword: nine,
                confirmPassword: nine,
            }).success,
        ).toBe(true);
    });
});
