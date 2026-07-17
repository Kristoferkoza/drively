import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getActiveSheetFiltersCount } from '@/app/(dashboard)/strefa-kierowcy/components/filters/helpers';
import type {
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
} from '@/app/(dashboard)/strefa-kierowcy/components/filters/types';

const emptyValues: DriverZoneFilterValues = {
    kategoria: '',
    aktualnoscTresci: '',
    tag: '',
    miasto: '',
    typMaterialu: '',
    tematNauki: '',
    etapKursu: '',
    typCeny: '',
    poziomMaterialu: '',
    czasMaterialu: '',
    statusAutora: '',
    dataPublikacji: '',
    dataObowiazywania: '',
    dataWeryfikacji: '',
    zakres: '',
    poziomWplywu: '',
    alerty: '',
    statusFirmy: '',
    typPracy: '',
    typUmowy: '',
    trybPracy: '',
    doswiadczenie: '',
    wynagrodzenie: '',
    sortowanie: '',
};

const materialVisibility: DriverZoneFilterVisibility = {
    showMaterialFilters: true,
    showLegalUpdateFilters: false,
    showJobOfferFilters: false,
};

const legalVisibility: DriverZoneFilterVisibility = {
    showMaterialFilters: false,
    showLegalUpdateFilters: true,
    showJobOfferFilters: false,
};

const jobOfferVisibility: DriverZoneFilterVisibility = {
    showMaterialFilters: false,
    showLegalUpdateFilters: false,
    showJobOfferFilters: true,
};

describe('getActiveSheetFiltersCount', () => {
    it('returns 0 when all filters are empty', () => {
        assert.equal(
            getActiveSheetFiltersCount(emptyValues, materialVisibility),
            0,
        );
        assert.equal(
            getActiveSheetFiltersCount(emptyValues, legalVisibility),
            0,
        );
        assert.equal(
            getActiveSheetFiltersCount(emptyValues, jobOfferVisibility),
            0,
        );
    });

    it('counts active educational material filters', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            aktualnoscTresci: 'fresh',
            tag: 'teoria',
            miasto: 'Warszawa',
            tematNauki: 'manewry',
        };

        assert.equal(getActiveSheetFiltersCount(values, materialVisibility), 4);
    });

    it('counts active legal update filters', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            tag: 'ustawa',
            poziomWplywu: 'high',
            dataPublikacji: '2026-01-01',
        };

        assert.equal(getActiveSheetFiltersCount(values, legalVisibility), 3);
    });

    it('counts active job offer filters', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            kategoria: 'B',
            typUmowy: 'B2B',
            trybPracy: 'remote',
        };

        assert.equal(getActiveSheetFiltersCount(values, jobOfferVisibility), 3);
    });

    it('counts shared filters (tag, content freshness) in every variant', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            aktualnoscTresci: 'fresh',
            tag: 'teoria',
        };

        assert.equal(getActiveSheetFiltersCount(values, materialVisibility), 2);
        assert.equal(getActiveSheetFiltersCount(values, legalVisibility), 2);
        assert.equal(getActiveSheetFiltersCount(values, jobOfferVisibility), 2);
    });

    it('counts kind-specific material selects (category, material type)', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            kategoria: 'B',
            typMaterialu: 'CHECKLIST',
        };

        assert.equal(getActiveSheetFiltersCount(values, materialVisibility), 2);
    });

    it('counts kind-specific legal update selects (category, scope)', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            kategoria: 'B',
            zakres: 'NATIONAL',
        };

        assert.equal(getActiveSheetFiltersCount(values, legalVisibility), 2);
    });

    it('counts kind-specific job offer selects (city, job type)', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            miasto: 'Warszawa',
            typPracy: 'INSTRUCTOR',
        };

        assert.equal(getActiveSheetFiltersCount(values, jobOfferVisibility), 2);
    });
});
