import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sanitizeNextPath } from '@/lib/auth/next-path';

describe('sanitizeNextPath', () => {
    it('accepts relative paths starting with /', () => {
        assert.equal(
            sanitizeNextPath('/wyszukiwarka/kursy/abc'),
            '/wyszukiwarka/kursy/abc',
        );
        assert.equal(
            sanitizeNextPath('/szkoly-jazdy/lodz'),
            '/szkoly-jazdy/lodz',
        );
        assert.equal(
            sanitizeNextPath('/wyszukiwarka/kursy/abc?tab=warianty'),
            '/wyszukiwarka/kursy/abc?tab=warianty',
        );
    });

    it('rejects protocol-relative URL (//host)', () => {
        assert.equal(sanitizeNextPath('//evil.example'), null);
    });

    it('rejects absolute URLs with a protocol', () => {
        assert.equal(sanitizeNextPath('https://evil.example/x'), null);
        assert.equal(sanitizeNextPath('http://evil.example'), null);
        assert.equal(sanitizeNextPath('javascript:alert(1)'), null);
    });

    it('rejects backslashes (URL parser bypass)', () => {
        assert.equal(sanitizeNextPath('/\\evil.example'), null);
        assert.equal(sanitizeNextPath('/sciezka\\..\\admin'), null);
    });

    it('rejects control characters (tab/CR/LF - browsers strip them)', () => {
        assert.equal(sanitizeNextPath('/\t/evil.example'), null);
        assert.equal(sanitizeNextPath('/\n/evil.example'), null);
        assert.equal(sanitizeNextPath('/\r/evil.example'), null);
    });

    it('rejects empty and non-string values', () => {
        assert.equal(sanitizeNextPath(''), null);
        assert.equal(sanitizeNextPath(undefined), null);
        assert.equal(sanitizeNextPath(null), null);
        assert.equal(sanitizeNextPath(42), null);
    });

    it('rejects paths without a leading /', () => {
        assert.equal(sanitizeNextPath('wyszukiwarka'), null);
    });

    it('rejects excessively long values', () => {
        assert.equal(sanitizeNextPath(`/${'a'.repeat(600)}`), null);
    });

    it('accepts exactly 512 characters, rejects 513', () => {
        const maxLength = `/${'a'.repeat(511)}`;
        assert.equal(sanitizeNextPath(maxLength), maxLength);
        assert.equal(sanitizeNextPath(`/${'a'.repeat(512)}`), null);
    });
});
