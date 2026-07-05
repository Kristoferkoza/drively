import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveTheoryLang } from '../../src/app/(dashboard)/teoria/lib/theory-locale';

describe('resolveTheoryLang', () => {
    it('zwraca undefined dla polskiego (baza PL)', () => {
        assert.equal(resolveTheoryLang('pl'), undefined);
    });

    it('zwraca kod jezyka dla uk/de/en', () => {
        assert.equal(resolveTheoryLang('uk'), 'uk');
        assert.equal(resolveTheoryLang('de'), 'de');
        assert.equal(resolveTheoryLang('en'), 'en');
    });

    it('zwraca undefined dla nieznanego', () => {
        assert.equal(resolveTheoryLang('xx'), undefined);
    });
});
