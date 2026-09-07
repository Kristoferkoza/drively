import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { BRAND_DOMAIN } from '@/lib/brand';
import { resolveMediaUrl } from '@/lib/media-url';

describe('resolveMediaUrl', () => {
    it('keeps an upload same-origin whatever host the backend recorded', () => {
        // A cover uploaded through localhost used to keep that host, and the
        // school list threw during server rendering because next/image refuses
        // a host outside the allow-list.
        assert.equal(
            resolveMediaUrl('http://localhost:8000/media/covers/a.webp'),
            '/media/covers/a.webp',
        );
        assert.equal(
            resolveMediaUrl(`https://api.${BRAND_DOMAIN}/media/covers/a.webp`),
            '/media/covers/a.webp',
        );
    });

    it('leaves a relative media path alone', () => {
        assert.equal(
            resolveMediaUrl('/media/demo/logo.webp'),
            '/media/demo/logo.webp',
        );
    });

    it('keeps a query string, which signed media needs', () => {
        assert.equal(
            resolveMediaUrl(`https://api.${BRAND_DOMAIN}/media/x.webp?v=2`),
            '/media/x.webp?v=2',
        );
    });

    it('does not touch an address outside the media folder', () => {
        assert.equal(
            resolveMediaUrl('https://images.unsplash.com/photo-1'),
            'https://images.unsplash.com/photo-1',
        );
    });

    it('has nothing to resolve for an empty value', () => {
        assert.equal(resolveMediaUrl(''), '');
        assert.equal(resolveMediaUrl(null), '');
        assert.equal(resolveMediaUrl(undefined), '');
    });
});
