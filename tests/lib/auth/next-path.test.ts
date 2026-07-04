import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sanitizeNextPath } from '@/lib/auth/next-path';

describe('sanitizeNextPath', () => {
    it('akceptuje sciezki wzgledne zaczynajace sie od /', () => {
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

    it('odrzuca protocol-relative URL (//host)', () => {
        assert.equal(sanitizeNextPath('//evil.example'), null);
    });

    it('odrzuca absolutne URL-e z protokolem', () => {
        assert.equal(sanitizeNextPath('https://evil.example/x'), null);
        assert.equal(sanitizeNextPath('http://evil.example'), null);
        assert.equal(sanitizeNextPath('javascript:alert(1)'), null);
    });

    it('odrzuca backslashe (obejscie parserow URL)', () => {
        assert.equal(sanitizeNextPath('/\\evil.example'), null);
        assert.equal(sanitizeNextPath('/sciezka\\..\\admin'), null);
    });

    it('odrzuca znaki sterujace (tab/CR/LF - przegladarki je usuwaja)', () => {
        assert.equal(sanitizeNextPath('/\t/evil.example'), null);
        assert.equal(sanitizeNextPath('/\n/evil.example'), null);
        assert.equal(sanitizeNextPath('/\r/evil.example'), null);
    });

    it('odrzuca wartosci puste i nie-stringi', () => {
        assert.equal(sanitizeNextPath(''), null);
        assert.equal(sanitizeNextPath(undefined), null);
        assert.equal(sanitizeNextPath(null), null);
        assert.equal(sanitizeNextPath(42), null);
    });

    it('odrzuca sciezki bez wiodacego /', () => {
        assert.equal(sanitizeNextPath('wyszukiwarka'), null);
    });

    it('odrzuca przesadnie dlugie wartosci', () => {
        assert.equal(sanitizeNextPath(`/${'a'.repeat(600)}`), null);
    });

    it('akceptuje dokladnie 512 znakow, odrzuca 513', () => {
        const maxLength = `/${'a'.repeat(511)}`;
        assert.equal(sanitizeNextPath(maxLength), maxLength);
        assert.equal(sanitizeNextPath(`/${'a'.repeat(512)}`), null);
    });
});
