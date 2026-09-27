import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    userProfileSaveSchema,
    userProfileSchema,
} from '@/app/(dashboard)/profil/dane/lib/schemas';

const stored = {
    uuid: '11111111-1111-4111-8111-111111111111',
    firstName: 'Anna',
    lastName: 'Nowak',
    email: 'anna@example.com',
    birthDate: '',
    phone: '',
    avatarUrl: '',
    mediaLimits: {
        avatar: { available: true, retryAfterSeconds: null, availableAt: null },
    },
};

describe('personal details: reading versus saving', () => {
    it('reads an account that has no birth date and no phone yet', () => {
        const profile = userProfileSchema.parse(stored);

        assert.equal(profile.birthDate, '');
        assert.equal(profile.phone, '');
        assert.equal(profile.fullName, 'Anna Nowak');
    });

    // The backend keeps both names blank-able, and this page is where they get filled in.
    it('reads an account that has no name yet', () => {
        const profile = userProfileSchema.parse({
            ...stored,
            firstName: '',
            lastName: '',
        });

        assert.equal(profile.firstName, '');
        assert.equal(profile.lastName, '');
        assert.equal(profile.fullName, '');
    });

    it('still demands the name when the form is saved', () => {
        const { avatarUrl: _avatar, mediaLimits: _limits, ...input } = stored;
        const result = userProfileSaveSchema.safeParse({
            ...input,
            firstName: '',
            lastName: '',
        });

        assert.equal(result.success, false);
        const paths = result.success
            ? []
            : result.error.issues.map((issue) => issue.path.join('.'));
        assert.ok(paths.includes('firstName'));
        assert.ok(paths.includes('lastName'));
    });

    it('still demands both when the form is saved', () => {
        const { avatarUrl: _avatar, mediaLimits: _limits, ...input } = stored;
        const result = userProfileSaveSchema.safeParse(input);

        assert.equal(result.success, false);
        const paths = result.success
            ? []
            : result.error.issues.map((issue) => issue.path.join('.'));
        assert.ok(paths.includes('birthDate'));
        assert.ok(paths.includes('phone'));
    });
});
