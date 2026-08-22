import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    cityToLocationPatch,
    describeLocationPoint,
    deviceToLocationPatch,
} from '@/components/school-search/location/patches';
import type { SearchCity } from '@/components/school-search/schemas';

const city = (overrides: Partial<SearchCity> = {}): SearchCity => ({
    city: 'Toruń',
    citySlug: 'torun',
    schoolCount: 41,
    lat: 53.01,
    lng: 18.6,
    ...overrides,
});

describe('cityToLocationPatch', () => {
    it('takes the reference point from the city centroid', () => {
        assert.deepEqual(cityToLocationPatch(city(), 'rating'), {
            miasto: 'Toruń',
            szerokosc: '53.01',
            dlugosc: '18.6',
            promienKm: '10',
            sortowanie: 'distance',
            strona: 0,
        });
    });

    it('keeps a radius the learner already chose', () => {
        const patch = cityToLocationPatch(city(), 'rating', '25');
        assert.equal(patch.promienKm, '25');
    });

    it('sets only the city when its schools were never geocoded', () => {
        assert.deepEqual(
            cityToLocationPatch(city({ lat: null, lng: null }), 'rating'),
            {
                miasto: 'Toruń',
                szerokosc: null,
                dlugosc: null,
                promienKm: null,
                sortowanie: 'rating',
                strona: 0,
            },
        );
    });

    it('stops sorting by distance when the point goes away', () => {
        const patch = cityToLocationPatch(
            city({ lat: null, lng: null }),
            'distance',
        );
        assert.equal(patch.sortowanie, 'rating');
    });
});

describe('deviceToLocationPatch', () => {
    it('rounds the device position and sorts by distance', () => {
        assert.deepEqual(
            deviceToLocationPatch(
                { latitude: 52.2296756, longitude: 21.0122287 },
                '',
            ),
            {
                szerokosc: '52.229676',
                dlugosc: '21.012229',
                promienKm: '10',
                sortowanie: 'distance',
                strona: 0,
            },
        );
    });

    it('keeps the radius already in the url', () => {
        const patch = deviceToLocationPatch(
            { latitude: 52.2, longitude: 21 },
            '50',
        );
        assert.equal(patch.promienKm, '50');
    });
});

describe('describeLocationPoint', () => {
    it('says the whole country when nothing is set', () => {
        assert.equal(
            describeLocationPoint({ miasto: '', szerokosc: '', dlugosc: '' }),
            'Cała Polska',
        );
    });

    it('names the city when one is picked', () => {
        assert.equal(
            describeLocationPoint({
                miasto: 'Toruń',
                szerokosc: '53.01',
                dlugosc: '18.6',
            }),
            'Toruń',
        );
    });

    it('describes a device position without naming a city', () => {
        assert.equal(
            describeLocationPoint({
                miasto: '',
                szerokosc: '52.23',
                dlugosc: '21.01',
            }),
            'Blisko Ciebie',
        );
    });
});
