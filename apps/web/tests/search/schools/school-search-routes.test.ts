import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    APP_SEARCH_CAPABILITIES,
    PUBLIC_SEARCH_CAPABILITIES,
} from '@/components/school-search/capabilities';
import { buildSchoolHref } from '@/components/school-search/routes';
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
