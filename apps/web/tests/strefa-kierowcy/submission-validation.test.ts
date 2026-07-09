import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getDriverZoneInlineUrlCount,
    hasBlockedDriverZonePhrase,
    usesBlockedDriverZoneDomain,
} from '@/app/(dashboard)/strefa-kierowcy/lib/schemas/submissionValidation';

describe('getDriverZoneInlineUrlCount', () => {
    it('zlicza adresy http i https we wszystkich polach', () => {
        const count = getDriverZoneInlineUrlCount([
            'Sprawdź https://example.com i http://testy.pl/artykul',
            'Bez żadnego linku',
            'Jeszcze jeden: https://example.org/materialy?tag=pkk',
        ]);

        assert.equal(count, 3);
    });

    it('zwraca zero dla tekstu bez linków', () => {
        const count = getDriverZoneInlineUrlCount([
            'Opis materiału o PKK',
            'example.com bez protokołu to nie link',
        ]);

        assert.equal(count, 0);
    });

    it('zlicza kilka linków w jednym polu', () => {
        const count = getDriverZoneInlineUrlCount([
            'https://a.pl https://b.pl https://c.pl https://d.pl',
        ]);

        assert.equal(count, 4);
    });

    it('nie łączy linku z nawiasem domykającym', () => {
        const count = getDriverZoneInlineUrlCount([
            'Zobacz stronę (https://example.com/cennik) po szczegóły',
        ]);

        assert.equal(count, 1);
    });
});

describe('usesBlockedDriverZoneDomain', () => {
    it('blokuje skracacz linków', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://bit.ly/3xYzAbC'),
            true,
        );
    });

    it('blokuje domenę z prefiksem www', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://www.tinyurl.com/kurs'),
            true,
        );
    });

    it('blokuje subdomenę zablokowanej domeny', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://promo.t.co/oferta'),
            true,
        );
    });

    it('przepuszcza zwykłą domenę', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://example.com/materialy'),
            false,
        );
    });

    it('nie blokuje domeny, która tylko zawiera zablokowaną nazwę w ścieżce', () => {
        assert.equal(
            usesBlockedDriverZoneDomain('https://example.com/bit.ly'),
            false,
        );
    });

    it('zwraca false dla tekstu niebędącego adresem URL', () => {
        assert.equal(usesBlockedDriverZoneDomain('to nie jest link'), false);
        assert.equal(usesBlockedDriverZoneDomain(''), false);
    });
});

describe('hasBlockedDriverZonePhrase', () => {
    it('wykrywa zablokowaną frazę', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Oferuję prawo jazdy bez egzaminu w tydzień',
            ),
            true,
        );
    });

    it('wykrywa frazę niezależnie od wielkości liter (w tym polskich znaków)', () => {
        assert.equal(
            hasBlockedDriverZonePhrase('ZAŁATWIĘ PRAWO JAZDY od ręki'),
            true,
        );
    });

    it('wykrywa frazę rozbitą wielokrotnymi spacjami i nową linią', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Pełna gwarancja   zdania\nza pierwszym razem',
            ),
            true,
        );
    });

    it('przepuszcza zwykły opis materiału', () => {
        assert.equal(
            hasBlockedDriverZonePhrase(
                'Kompletny przewodnik po egzaminie praktycznym kat. B',
            ),
            false,
        );
    });
});
