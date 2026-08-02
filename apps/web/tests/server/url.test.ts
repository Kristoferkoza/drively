import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildBackendUrl } from '@/server/url';

const BASE = 'http://backend:8000';

describe('buildBackendUrl', () => {
    it('returns the plain URL when there are no params', () => {
        assert.equal(
            buildBackendUrl(BASE, '/api/v1/auth/me/'),
            'http://backend:8000/api/v1/auth/me/',
        );
    });

    it('drops params that carry no value', () => {
        const url = buildBackendUrl(BASE, '/api/v1/schools/', {
            miasto: '',
            kategoria: '   ',
            promienKm: undefined,
            minOcena: null,
            limit: Number.NaN,
            offset: Number.POSITIVE_INFINITY,
        });

        assert.equal(url, 'http://backend:8000/api/v1/schools/');
    });

    it('keeps zero and false, which are values and not absences', () => {
        const url = buildBackendUrl(BASE, '/api/v1/schools/', {
            offset: 0,
            weekend: false,
        });

        assert.equal(
            url,
            'http://backend:8000/api/v1/schools/?offset=0&weekend=false',
        );
    });

    it('repeats the key once per item of an array param', () => {
        const url = buildBackendUrl(BASE, '/api/v1/schools/', {
            kategoria: ['B', 'C'],
            miasto: 'Kraków',
        });

        assert.equal(
            url,
            'http://backend:8000/api/v1/schools/?kategoria=B&kategoria=C&miasto=Krak%C3%B3w',
        );
    });
});
