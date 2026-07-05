import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { defaultLocale, isSupportedLocale, resolveLocale } from '@/i18n/config';

describe('isSupportedLocale', () => {
    it('akceptuje obslugiwane locale', () => {
        assert.equal(isSupportedLocale('uk'), true);
        assert.equal(isSupportedLocale('pl'), true);
    });

    it('odrzuca nieznane wartosci i nie-stringi', () => {
        assert.equal(isSupportedLocale('xx'), false);
        assert.equal(isSupportedLocale(''), false);
        assert.equal(isSupportedLocale(undefined), false);
        assert.equal(isSupportedLocale(42), false);
    });
});

describe('resolveLocale', () => {
    it('zwraca podane locale gdy obslugiwane', () => {
        assert.equal(resolveLocale('de'), 'de');
    });

    it('spada do defaultLocale gdy brak lub nieznane', () => {
        assert.equal(resolveLocale(undefined), defaultLocale);
        assert.equal(resolveLocale('xx'), defaultLocale);
        assert.equal(defaultLocale, 'pl');
    });
});
