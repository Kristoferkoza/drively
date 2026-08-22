import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { resolveCityFilter } from '@/components/school-search/city-filter';
import type { SearchCity } from '@/components/school-search/schemas';

const cities: SearchCity[] = [
    { city: 'Ruda', citySlug: 'ruda', schoolCount: 2 },
    { city: 'Ruda Śląska', citySlug: 'ruda-slaska', schoolCount: 5 },
    { city: 'Toruń', citySlug: 'torun', schoolCount: 41 },
];

describe('resolveCityFilter', () => {
    it('sends nothing when no city is chosen', () => {
        assert.deepEqual(resolveCityFilter('', cities), {});
    });

    it('sends the exact slug for a city from the index', () => {
        assert.deepEqual(resolveCityFilter('Toruń', cities), {
            citySlug: 'torun',
        });
    });

    it('does not let one city name swallow another', () => {
        // The whole point: `city` matches with icontains on the backend, so
        // "Ruda" used to bring "Ruda Śląska" along with it.
        assert.deepEqual(resolveCityFilter('Ruda', cities), {
            citySlug: 'ruda',
        });
    });

    it('falls back to the loose name filter for a city it does not know', () => {
        assert.deepEqual(resolveCityFilter('Zakopane', cities), {
            city: 'Zakopane',
        });
    });

    it('falls back when the index could not be loaded at all', () => {
        assert.deepEqual(resolveCityFilter('Toruń', []), { city: 'Toruń' });
    });
});
