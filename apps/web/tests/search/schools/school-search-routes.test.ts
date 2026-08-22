import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    APP_SEARCH_CAPABILITIES,
    PUBLIC_SEARCH_CAPABILITIES,
} from '@/components/school-search/capabilities';
import {
    buildOfferHref,
    buildSchoolHref,
    buildSchoolReviewsHref,
} from '@/components/school-search/routes';
import type { DrivingSchool } from '@/components/school-search/schemas';

const school = (overrides: Partial<DrivingSchool> = {}) =>
    ({
        uuid: '22222222-2222-2222-2222-222222222222',
        slug: 'osk-testowa',
        citySlug: 'torun',
        ...overrides,
    }) as DrivingSchool;

describe('buildSchoolHref', () => {
    it('addresses a school by slug on the public catalogue', () => {
        assert.equal(
            buildSchoolHref(school(), PUBLIC_SEARCH_CAPABILITIES),
            '/szkoly-jazdy/torun/osk-testowa',
        );
    });

    it('addresses a school by uuid in the panel', () => {
        assert.equal(
            buildSchoolHref(school(), APP_SEARCH_CAPABILITIES),
            '/wyszukiwarka/szkoly/22222222-2222-2222-2222-222222222222',
        );
    });

    it('carries the filters that decide which offer the profile opens on', () => {
        assert.equal(
            buildSchoolHref(school(), PUBLIC_SEARCH_CAPABILITIES, {
                kategoria: 'B',
                trybKursu: 'STANDARD',
            }),
            '/szkoly-jazdy/torun/osk-testowa?kategoria=B&trybKursu=STANDARD',
        );
    });

    it('omits an unset filter rather than sending it empty', () => {
        assert.equal(
            buildSchoolHref(school(), PUBLIC_SEARCH_CAPABILITIES, {
                kategoria: '',
                trybKursu: null,
            }),
            '/szkoly-jazdy/torun/osk-testowa',
        );
    });

    it('falls back to the panel address when the slugs are missing', () => {
        assert.equal(
            buildSchoolHref(
                school({ slug: '', citySlug: '' }),
                PUBLIC_SEARCH_CAPABILITIES,
            ),
            '/wyszukiwarka/szkoly/22222222-2222-2222-2222-222222222222',
        );
    });
});

describe('buildOfferHref', () => {
    const offerSchool = { slug: 'osk-testowa', citySlug: 'torun' };
    const courseUuid = '33333333-3333-3333-3333-333333333333';

    it('nests the offer under the school on the public catalogue', () => {
        assert.equal(
            buildOfferHref(offerSchool, courseUuid, PUBLIC_SEARCH_CAPABILITIES),
            `/szkoly-jazdy/torun/osk-testowa/kursy/${courseUuid}`,
        );
    });

    it('addresses the offer by uuid in the panel', () => {
        assert.equal(
            buildOfferHref(offerSchool, courseUuid, APP_SEARCH_CAPABILITIES),
            `/wyszukiwarka/kursy/${courseUuid}`,
        );
    });

    it('falls back to the panel address when the slugs are missing', () => {
        assert.equal(
            buildOfferHref(
                { slug: '', citySlug: '' },
                courseUuid,
                PUBLIC_SEARCH_CAPABILITIES,
            ),
            `/wyszukiwarka/kursy/${courseUuid}`,
        );
    });
});

describe('buildSchoolReviewsHref', () => {
    const schoolUuid = '22222222-2222-2222-2222-222222222222';

    it('has no reviews page to offer on the public catalogue', () => {
        assert.equal(
            buildSchoolReviewsHref(schoolUuid, PUBLIC_SEARCH_CAPABILITIES),
            null,
        );
    });

    it('links to the panel reviews page', () => {
        assert.equal(
            buildSchoolReviewsHref(schoolUuid, APP_SEARCH_CAPABILITIES),
            `/wyszukiwarka/szkoly/${schoolUuid}/opinie`,
        );
    });
});
