import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type {
    SchoolSearchFilters,
    SchoolSearchFlags,
} from '@/components/school-search/filter-types';
import { countActiveAdvancedFilters } from '@/components/school-search/filters/active-filters';
import { SHEET_FILTER_KEYS } from '@/components/school-search/reset-patches';

const emptyFilters: SchoolSearchFilters = {
    nazwa: '',
    kategoria: '',
    trybKursu: '',
    sortowanie: 'rating',
    miasto: '',
    szerokosc: '',
    dlugosc: '',
    promienKm: '',
    cenaOd: '',
    cenaDo: '',
    raty: '',
    minOcena: '',
    minZdawalnosc: '',
    minGodzinPraktyki: '',
    tylkoZweryfikowane: '',
    dostepneTeraz: '',
    trybTeorii: '',
    startDo: '',
    weekend: '',
};

const noFlags: SchoolSearchFlags = {
    hasAvailableNowFilter: false,
    hasInstallmentsFilter: false,
    hasTheoryModeFilter: false,
    hasWeekendFilter: false,
    hasLocationFilter: false,
    hasVerifiedFilter: false,
    isLocating: false,
    locationError: '',
};

describe('countActiveAdvancedFilters', () => {
    it('counts nothing when no sheet filter is set', () => {
        assert.equal(countActiveAdvancedFilters(emptyFilters, noFlags), 0);
    });

    it('counts the theory mode, the latest start and weekends', () => {
        assert.equal(
            countActiveAdvancedFilters(
                {
                    ...emptyFilters,
                    trybTeorii: 'online',
                    startDo: '2026-11-30',
                },
                {
                    ...noFlags,
                    hasTheoryModeFilter: true,
                    hasWeekendFilter: true,
                },
            ),
            3,
        );
    });

    it('counts every filter the sheet clears, a location once', () => {
        const allSet = {
            ...emptyFilters,
            ...Object.fromEntries(SHEET_FILTER_KEYS.map((key) => [key, 'x'])),
        };
        const allFlags: SchoolSearchFlags = {
            hasAvailableNowFilter: true,
            hasInstallmentsFilter: true,
            hasTheoryModeFilter: true,
            hasWeekendFilter: true,
            hasLocationFilter: true,
            hasVerifiedFilter: true,
            isLocating: false,
            locationError: '',
        };

        // Latitude, longitude and radius are one location.
        assert.equal(
            countActiveAdvancedFilters(allSet, allFlags),
            SHEET_FILTER_KEYS.length - 2,
        );
    });

    it('leaves the name, category and order to their own controls', () => {
        assert.equal(
            countActiveAdvancedFilters(
                {
                    ...emptyFilters,
                    nazwa: 'Autowera',
                    kategoria: 'B',
                    trybKursu: 'standard',
                    sortowanie: 'price',
                },
                noFlags,
            ),
            0,
        );
    });
});
