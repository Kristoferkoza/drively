import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { userProfileSaveSchema } from '@/app/(dashboard)/profil/dane/lib/schemas';
import { registrationSharedFieldsSchema } from '@/lib/auth/registration-fields';

const profilePhone = userProfileSaveSchema.shape.phone;
const registrationPhone = registrationSharedFieldsSchema.shape.phone;

describe('phone number rule', () => {
    // The profile used to demand a digit right after the plus, so a number the
    // registration and the backend accept could not be saved on the profile.
    it('accepts on the profile a number the registration accepts', () => {
        const number = '+ 48 600 100 200';

        assert.equal(registrationPhone.safeParse(number).success, true);
        assert.equal(profilePhone.safeParse(number).success, true);
    });

    it('refuses letters in both places', () => {
        assert.equal(registrationPhone.safeParse('600abc100').success, false);
        assert.equal(profilePhone.safeParse('600abc100').success, false);
    });

    it('refuses more than 32 characters in both places', () => {
        const tooLong = '6'.repeat(33);

        assert.equal(registrationPhone.safeParse(tooLong).success, false);
        assert.equal(profilePhone.safeParse(tooLong).success, false);
    });
});
