import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { canSubmitAccountDeletion } from '@/app/(dashboard)/profil/akcje/lib/can-delete-account';

const PHRASE = 'USUŃ KONTO';

describe('canSubmitAccountDeletion', () => {
    it('waits for the password on an account that has one', () => {
        assert.equal(
            canSubmitAccountDeletion({
                confirmation: PHRASE,
                currentPassword: '',
                hasPassword: true,
            }),
            false,
        );
        assert.equal(
            canSubmitAccountDeletion({
                confirmation: PHRASE,
                currentPassword: 'StrongPass123!',
                hasPassword: true,
            }),
            true,
        );
    });

    it('needs no password on a social-login account', () => {
        assert.equal(
            canSubmitAccountDeletion({
                confirmation: PHRASE,
                currentPassword: '',
                hasPassword: false,
            }),
            true,
        );
    });

    it('waits for the confirmation phrase either way', () => {
        for (const hasPassword of [true, false]) {
            assert.equal(
                canSubmitAccountDeletion({
                    confirmation: 'usuń',
                    currentPassword: 'StrongPass123!',
                    hasPassword,
                }),
                false,
            );
        }
    });
});
