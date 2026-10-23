import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getActiveSheetFiltersCount,
    getSheetFiltersClearPatch,
} from '@/app/(dashboard)/strefa-kierowcy/components/filters/helpers';
import type { DriverZoneFilterValues } from '@/app/(dashboard)/strefa-kierowcy/components/filters/types';

const emptyValues: DriverZoneFilterValues = {
    kategoria: '',
    aktualnoscTresci: '',
    tag: '',
    miasto: '',
    typMaterialu: '',
    tematNauki: '',
    etapKursu: '',
    poziomMaterialu: '',
    czasMaterialu: '',
    statusAutora: '',
    dataPublikacji: '',
    dataObowiazywania: '',
    dataWeryfikacji: '',
    zakres: '',
    poziomWplywu: '',
    alerty: '',
    sortowanie: '',
};

const material = 'EDUCATIONAL_MATERIAL';
const legal = 'LEGAL_UPDATE';

describe('getActiveSheetFiltersCount', () => {
    it('returns 0 when all filters are empty', () => {
        assert.equal(getActiveSheetFiltersCount(emptyValues, material), 0);
        assert.equal(getActiveSheetFiltersCount(emptyValues, legal), 0);
    });

    it('counts active educational material filters', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            aktualnoscTresci: 'fresh',
            tag: 'teoria',
            miasto: 'Warszawa',
            tematNauki: 'manewry',
        };

        assert.equal(getActiveSheetFiltersCount(values, material), 4);
    });

    it('counts active legal update filters', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            tag: 'ustawa',
            poziomWplywu: 'high',
            dataPublikacji: '2026-01-01',
        };

        assert.equal(getActiveSheetFiltersCount(values, legal), 3);
    });

    it('counts shared filters (tag, content freshness) in every variant', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            aktualnoscTresci: 'fresh',
            tag: 'teoria',
        };

        assert.equal(getActiveSheetFiltersCount(values, material), 2);
        assert.equal(getActiveSheetFiltersCount(values, legal), 2);
    });

    it('counts kind-specific material selects (category, material type)', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            kategoria: 'B',
            typMaterialu: 'CHECKLIST',
        };

        assert.equal(getActiveSheetFiltersCount(values, material), 2);
    });

    it('counts kind-specific legal update selects (category, scope)', () => {
        const values: DriverZoneFilterValues = {
            ...emptyValues,
            kategoria: 'B',
            zakres: 'NATIONAL',
        };

        assert.equal(getActiveSheetFiltersCount(values, legal), 2);
    });

    it('clears exactly the sheet filters it counts for each kind', () => {
        const sheetFilters = [
            [
                material,
                [
                    'kategoria',
                    'typMaterialu',
                    'aktualnoscTresci',
                    'tag',
                    'miasto',
                    'tematNauki',
                    'etapKursu',
                    'poziomMaterialu',
                    'czasMaterialu',
                    'statusAutora',
                ],
            ],
            [
                legal,
                [
                    'kategoria',
                    'zakres',
                    'aktualnoscTresci',
                    'tag',
                    'miasto',
                    'poziomWplywu',
                    'alerty',
                    'dataPublikacji',
                    'dataObowiazywania',
                    'dataWeryfikacji',
                ],
            ],
        ] as const;

        for (const [kind, keys] of sheetFilters) {
            const filled: DriverZoneFilterValues = {
                ...emptyValues,
                ...Object.fromEntries(keys.map((key) => [key, 'set'])),
            };

            assert.deepEqual(
                getSheetFiltersClearPatch(kind),
                Object.fromEntries(keys.map((key) => [key, ''])),
            );
            assert.equal(getActiveSheetFiltersCount(filled, kind), keys.length);
        }
    });
});
