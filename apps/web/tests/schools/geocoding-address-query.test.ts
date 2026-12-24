import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildGeocodingQuery } from '@/lib/geocoding/address-query';

describe('buildGeocodingQuery', () => {
    it('drops the street-type prefix and the flat number', () => {
        // Both parts independently made Nominatim return nothing for this real
        // Warsaw address; without them it resolves.
        assert.equal(
            buildGeocodingQuery({
                street: 'ul. Marcina Przykładowego 19/21 lok. 113',
                postalCode: '01-211',
                city: 'Warszawa',
            }),
            'Marcina Przykładowego 19/21, 01-211, Warszawa',
        );
    });

    it('keeps a compound building number, which is one address in Poland', () => {
        assert.equal(
            buildGeocodingQuery({
                street: 'Przykładowa 19/21',
                city: 'Warszawa',
            }),
            'Przykładowa 19/21, Warszawa',
        );
    });

    it('understands the other spellings of a flat', () => {
        for (const street of [
            'Puławska 12 m. 5',
            'Puławska 12 m 5',
            'Puławska 12, lokal 5',
            'Puławska 12 mieszkanie 5',
        ]) {
            assert.equal(
                buildGeocodingQuery({ street, city: 'Warszawa' }),
                'Puławska 12, Warszawa',
            );
        }
    });

    it('leaves a street whose name merely starts like a prefix alone', () => {
        assert.equal(
            buildGeocodingQuery({
                street: 'Aleksandra Fredry 8',
                city: 'Poznań',
            }),
            'Aleksandra Fredry 8, Poznań',
        );
    });

    it('is empty when there is nothing to ask about', () => {
        assert.equal(buildGeocodingQuery({}), '');
        assert.equal(
            buildGeocodingQuery({ street: '  ', city: null, postalCode: '' }),
            '',
        );
    });

    it('asks about a city alone when that is all the school gave', () => {
        assert.equal(buildGeocodingQuery({ city: 'Toruń' }), 'Toruń');
    });
});
