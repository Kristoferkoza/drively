import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { WIZARD_STEPS } from '@/app/(auth)/rejestracja/lib/constants';
import { stepSchemas } from '@/app/(auth)/rejestracja/lib/schemas';

const personal = {
    firstName: 'Anna',
    lastName: 'Kowalska',
    birthDate: '1998-11-05',
    phone: '+48 123 456 789',
};

const credentials = {
    email: 'anna@example.com',
    password: 'BardzoDlugieHaslo1',
    confirmPassword: 'BardzoDlugieHaslo1',
};

describe('register wizard steps', () => {
    it('splits the fields across three steps without overlap', () => {
        assert.deepEqual(
            WIZARD_STEPS.map((step) => step.id),
            ['personal', 'credentials', 'confirm'],
        );

        const fields = WIZARD_STEPS.flatMap((step) => step.fields);
        assert.equal(new Set(fields).size, fields.length);
    });

    it('accepts step one without an e-mail, a password or consents', () => {
        assert.equal(stepSchemas.personal.safeParse(personal).success, true);
    });

    it('accepts step two without the personal details', () => {
        assert.equal(
            stepSchemas.credentials.safeParse(credentials).success,
            true,
        );
    });

    it('rejects step two when the repeated password differs', () => {
        const result = stepSchemas.credentials.safeParse({
            ...credentials,
            confirmPassword: 'InneHasloZupelnie1',
        });

        assert.equal(result.success, false);
        assert.equal(result.error?.issues.at(0)?.path.at(0), 'confirmPassword');
    });

    it('rejects step three until every consent is given', () => {
        const consents = {
            confirmData: true,
            acceptTerms: true,
            acceptPrivacy: false,
        };

        assert.equal(stepSchemas.confirm.safeParse(consents).success, false);
        assert.equal(
            stepSchemas.confirm.safeParse({ ...consents, acceptPrivacy: true })
                .success,
            true,
        );
    });
});
