import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { normalizeWebsiteHref } from '@/utils/href';

describe('normalizeWebsiteHref', () => {
    it('prefixes https:// when no protocol is present', () => {
        assert.equal(
            normalizeWebsiteHref('example.com'),
            'https://example.com',
        );
    });

    it('keeps an existing http:// or https:// protocol', () => {
        assert.equal(
            normalizeWebsiteHref('http://example.com'),
            'http://example.com',
        );
        assert.equal(
            normalizeWebsiteHref('https://example.com'),
            'https://example.com',
        );
    });

    it('trims surrounding whitespace before normalizing', () => {
        assert.equal(
            normalizeWebsiteHref('  https://example.com  '),
            'https://example.com',
        );
        assert.equal(
            normalizeWebsiteHref('  example.com'),
            'https://example.com',
        );
    });

    it('returns null for empty, whitespace, null or undefined input', () => {
        assert.equal(normalizeWebsiteHref(''), null);
        assert.equal(normalizeWebsiteHref('   '), null);
        assert.equal(normalizeWebsiteHref(null), null);
        assert.equal(normalizeWebsiteHref(undefined), null);
    });
});
