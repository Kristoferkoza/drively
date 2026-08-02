import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { drivingSchoolDetailsSchema } from '@/app/(dashboard)/wyszukiwarka/szkoly/[uuid]/lib/schemas';

/**
 * L26-MKT-05: the second net under the public profile.
 *
 * The backend stopped sending the school's phone number and e-mail address, and
 * a test there guards that. This one guards the direction that test cannot: if
 * the fields ever come back, the boundary drops them, so no component can print
 * what somebody decided not to publish.
 */

const payload = (overrides: Record<string, unknown> = {}) => ({
    uuid: '3f2504e0-4f89-11d3-9a0c-0305e82c3301',
    name: 'OSK Kontaktowa',
    imageUrl: '',
    logoUrl: '',
    rating: 4.5,
    reviewCount: 12,
    passRate: 70,
    address: 'ul. Prosta 1',
    city: 'Warszawa',
    categories: ['B'],
    description: 'Opis szkoły',
    website: null,
    openingHours: '',
    location: null,
    instructors: [],
    vehicles: [],
    reviews: [],
    courses: [],
    ...overrides,
});

describe('public school detail contract', () => {
    it('parses a profile that carries no contact details', () => {
        const parsed = drivingSchoolDetailsSchema.safeParse(payload());

        assert.equal(
            parsed.success,
            true,
            JSON.stringify(parsed.error?.issues),
        );
    });

    it('drops a phone number and an e-mail the backend still sends', () => {
        const parsed = drivingSchoolDetailsSchema.safeParse(
            payload({
                phone: '+48 601 700 800',
                email: 'biuro@example.com',
            }),
        );

        assert.equal(parsed.success, true);
        assert.equal(
            JSON.stringify(parsed.data).includes('601 700 800'),
            false,
        );
        assert.equal(
            JSON.stringify(parsed.data).includes('biuro@example.com'),
            false,
        );
    });
});
