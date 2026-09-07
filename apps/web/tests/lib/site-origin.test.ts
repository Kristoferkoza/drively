import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

import { BRAND_ORIGIN } from '@/lib/brand';
import { absoluteUrl, getSiteOrigin } from '@/lib/site-origin';

const ORIGINAL_ORIGIN = process.env.NEXT_PUBLIC_APP_ORIGIN;

afterEach(() => {
    if (ORIGINAL_ORIGIN === undefined) {
        delete process.env.NEXT_PUBLIC_APP_ORIGIN;
    } else {
        process.env.NEXT_PUBLIC_APP_ORIGIN = ORIGINAL_ORIGIN;
    }
});

describe('getSiteOrigin', () => {
    it('returns NEXT_PUBLIC_APP_ORIGIN when it is set', () => {
        process.env.NEXT_PUBLIC_APP_ORIGIN = 'http://localhost:3001';
        assert.equal(getSiteOrigin(), 'http://localhost:3001');
    });

    it('falls back to the production domain when the env var is missing', () => {
        delete process.env.NEXT_PUBLIC_APP_ORIGIN;
        assert.equal(getSiteOrigin(), BRAND_ORIGIN);
    });
});

describe('absoluteUrl', () => {
    it('joins a relative path with the origin', () => {
        process.env.NEXT_PUBLIC_APP_ORIGIN = 'http://localhost:3001';
        assert.equal(
            absoluteUrl('/szkoly-jazdy/lodz'),
            'http://localhost:3001/szkoly-jazdy/lodz',
        );
    });
});
