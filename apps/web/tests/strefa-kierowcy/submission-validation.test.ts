import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getDriverZoneInlineUrlCount,
    hasBlockedDriverZonePhrase,
    usesBlockedDriverZoneDomain,
} from '@/app/(dashboard)/strefa-kierowcy/lib/schemas/submissionValidation';

describe('getDriverZoneInlineUrlCount', () => {
    it('counts http and https addresses across all fields', () => {
        const count = getDriverZoneInlineUrlCount([
            'Sprawdź https://example.com i http://testy.pl/artykul',
            'Bez żadnego linku',
            'Jeszcze jeden: https://example.org/materialy?tag=pkk',
        ]);

        assert.equal(count, 3);
    });

    it('returns zero for text without links', () => {
        const count = getDriverZoneInlineUrlCount([
            'Opis materiału o PKK',
            'example.com bez protokołu to nie link',
        ]);

        assert.equal(count, 0);
    });

    it('counts several links in a single field', () => {
        const count = getDriverZoneInlineUrlCount([
            'https://a.pl https://b.pl https://c.pl https://d.pl',
        ]);

        assert.equal(count, 4);
    });

    it('does not glue a closing parenthesis onto the link', () => {
        const count = getDriverZoneInlineUrlCount([
            'Zobacz stronę (https://example.com/cennik) po szczegóły',
        ]);

        assert.equal(count, 1);
    });
});

describe('usesBlockedDriverZoneDomain', () => {
    it('blocks a link shortener', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://bit.ly/3xYzAbC'),
            true,
        );
    });

    it('blocks a domain with a www prefix', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://www.tinyurl.com/kurs'),
            true,
        );
    });

    it('blocks a subdomain of a blocked domain', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://promo.t.co/oferta'),
            true,
        );
    });

    it('allows an ordinary domain', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://example.com/materialy'),
            false,
        );
    });

    it('does not block a domain that only contains a blocked name in its path', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://example.com/bit.ly'),
            false,
        );
    });

    it('returns false for text that is not a URL', () => {
        assert.equal(usesBlockedDriverZoneDomain('to nie jest link'), false);
        assert.equal(usesBlockedDriverZoneDomain(''), false);
    });
});

describe('hasBlockedDriverZonePhrase', () => {
    it('detects a blocked phrase', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Oferuję prawo jazdy bez egzaminu w tydzień',
            ),
            true,
        );
    });

    it('detects a phrase regardless of letter case, including Polish characters', () => {
        assert.equal(
            hasBlockedDriverZonePhrase('ZAŁATWIĘ PRAWO JAZDY od ręki'),
            true,
        );
    });

    it('detects a phrase split by repeated spaces and a newline', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Pełna gwarancja   zdania\nza pierwszym razem',
            ),
            true,
        );
    });

    it('allows an ordinary material description', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Kompletny przewodnik po egzaminie praktycznym kat. B',
            ),
            false,
        );
    });
});
