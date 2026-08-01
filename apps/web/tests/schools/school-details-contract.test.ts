import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { schoolDetails } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas';
import { formatPracticeHours } from '@/lib/formatters/number';
import {
    roleAttributesSchema,
    workPermissionsSchema,
} from '@/lib/work-permissions/schemas';

/**
 * L26-KON-01: two contract bugs that turned a correct backend answer into a
 * broken screen.
 *
 * The school centre required `z.email()` while the backend keeps the field
 * blank-able and its own settings form saves an empty value. Clearing the
 * address in settings therefore threw in the access gate of *every* school
 * subpage, so the change could not be undone from the panel that made it.
 *
 * The second one is quieter: the same number of practice hours was printed by
 * five separate functions, and two cards of one learner on one screen showed
 * "1,3 godz." next to "1.25 godz." - a rounded value beside a decimal point
 * Polish does not use, in visible text and in an aria-label.
 */

// Built from the schemas' own keys rather than spelled out: the point of this
// test is the e-mail field, and a hand-written list of forty booleans would go
// stale the first time the policy contract grows.
const allFalse = (shape: Record<string, unknown>) =>
    Object.fromEntries(Object.keys(shape).map((key) => [key, false]));

// Mirrors what `serializers/membership.py` sends for a school with no address.
const payload = (overrides: Record<string, unknown> = {}) => ({
    uuid: '3f2504e0-4f89-11d3-9a0c-0305e82c3301',
    slug: 'osk-bez-adresu',
    schoolName: 'OSK Bez Adresu',
    description: '',
    city: 'Warszawa',
    street: 'Prosta 1',
    postalCode: '00-001',
    phone: '+48 111 222 333',
    email: '',
    website: null,
    imageUrl: '',
    logoUrl: '',
    openingHours: '',
    rating: 4.5,
    reviewCount: 12,
    passRate: 70,
    categories: ['B'],
    location: null,
    registryNumber: '',
    registryAuthority: '',
    registryVerifiedAt: null,
    isRegistryVerified: false,
    joinCode: 'ABC123',
    permissions: allFalse(workPermissionsSchema.shape),
    roleAttributes: allFalse(roleAttributesSchema.shape),
    roleLabel: 'Właściciel',
    capabilities: { modules: {}, actions: {} },
    modules: [],
    ...overrides,
});

describe('school centre contract', () => {
    it('accepts a school that has no e-mail address', () => {
        const parsed = schoolDetails.safeParse(payload());

        assert.equal(
            parsed.success,
            true,
            JSON.stringify(parsed.error?.issues),
        );
        assert.equal(parsed.data?.email, '');
    });

    it('still refuses something that is neither an address nor blank', () => {
        // The union is what the backend allows, not "anything goes": a typo has
        // to stay a typo, or the panel would render it as a working address.
        const parsed = schoolDetails.safeParse(payload({ email: 'kontakt@' }));

        assert.equal(parsed.success, false);
    });

    it('accepts a real address unchanged', () => {
        const parsed = schoolDetails.safeParse(
            payload({ email: 'kontakt@example.com' }),
        );

        assert.equal(parsed.data?.email, 'kontakt@example.com');
    });
});

describe('practice hours', () => {
    it('prints a quarter of an hour the way Polish writes it', () => {
        // The value from the audit: the form steps by 15 minutes and the backend
        // keeps two decimal places, so 1.25 is reachable and was shown four ways.
        assert.equal(formatPracticeHours(1.25), '1,25 godz.');
    });

    it('does not round a fraction away', () => {
        assert.notEqual(formatPracticeHours(1.25), '1,3 godz.');
    });

    it('leaves a whole number whole', () => {
        assert.equal(formatPracticeHours(30), '30 godz.');
    });

    it('says nothing about hours it does not have', () => {
        assert.equal(formatPracticeHours(0), '0 godz.');
    });
});
