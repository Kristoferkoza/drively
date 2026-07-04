import assert from 'node:assert/strict';
import { afterEach, describe, it } from 'node:test';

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
    it('zwraca NEXT_PUBLIC_APP_ORIGIN gdy ustawione', () => {
        process.env.NEXT_PUBLIC_APP_ORIGIN = 'http://localhost:3001';
        assert.equal(getSiteOrigin(), 'http://localhost:3001');
    });

    it('fallback na domene produkcyjna gdy brak env', () => {
        delete process.env.NEXT_PUBLIC_APP_ORIGIN;
        assert.equal(getSiteOrigin(), 'https://drivingo.pl');
    });
});

describe('absoluteUrl', () => {
    it('sklada sciezke wzgledna z originem', () => {
        process.env.NEXT_PUBLIC_APP_ORIGIN = 'http://localhost:3001';
        assert.equal(
            absoluteUrl('/szkoly-jazdy/lodz'),
            'http://localhost:3001/szkoly-jazdy/lodz',
        );
    });
});
