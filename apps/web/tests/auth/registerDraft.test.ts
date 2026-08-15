import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    isDraftEmpty,
    readDraft,
    toDraft,
} from '@/app/(auth)/rejestracja/lib/draft';
import type { RegisterFormValues } from '@/app/(auth)/rejestracja/lib/schemas';

const filled: RegisterFormValues = {
    firstName: 'Anna',
    lastName: 'Kowalska',
    birthDate: '1998-11-05',
    phone: '+48 123 456 789',
    email: 'anna@example.com',
    password: 'BardzoDlugieHaslo1',
    confirmPassword: 'BardzoDlugieHaslo1',
    confirmData: true,
    acceptTerms: true,
    acceptPrivacy: true,
};

describe('register draft', () => {
    it('never carries the password', () => {
        const draft = toDraft(filled);
        const serialised = JSON.stringify(draft);

        assert.equal(serialised.includes('BardzoDlugieHaslo1'), false);
        assert.equal('password' in draft.values, false);
        assert.equal('confirmPassword' in draft.values, false);
    });

    it('never carries the consents, which have to be given again', () => {
        const draft = toDraft(filled);

        assert.equal('confirmData' in draft.values, false);
        assert.equal('acceptTerms' in draft.values, false);
        assert.equal('acceptPrivacy' in draft.values, false);
    });

    it('keeps the answers worth restoring', () => {
        const draft = toDraft(filled);

        assert.deepEqual(draft.values, {
            firstName: 'Anna',
            lastName: 'Kowalska',
            birthDate: '1998-11-05',
            phone: '+48 123 456 789',
            email: 'anna@example.com',
        });
    });

    it('reads back what it wrote', () => {
        const draft = toDraft(filled);

        assert.deepEqual(readDraft(JSON.stringify(draft)), draft);
    });

    it('discards storage that does not parse', () => {
        assert.equal(readDraft(null), null);
        assert.equal(readDraft(''), null);
        assert.equal(readDraft('{'), null);
        assert.equal(readDraft('{"values":{}}'), null);
        assert.equal(readDraft('{"values":{"firstName":1}}'), null);
    });

    it('treats an untouched form as nothing to restore', () => {
        const empty = toDraft({
            ...filled,
            firstName: '',
            lastName: '',
            birthDate: '',
            phone: '',
            email: '   ',
        });

        assert.equal(isDraftEmpty(empty), true);
        assert.equal(readDraft(JSON.stringify(empty)), null);
    });
});
