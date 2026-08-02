import { createLoader, parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

/**
 * What the driver-zone URL carries, defined once.
 *
 * The server loader and the client `useQueryStates` used to hold two copies of
 * this map. A default that drifted between them would produce no error and no
 * warning: the page would simply render one filter state and the widget would
 * claim another. Parsers come from `nuqs/server` so this module stays importable
 * from both sides.
 */
export const driverZoneFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    aktualnoscTresci: parseAsString.withDefault(''),
    tag: parseAsString.withDefault(''),
    miasto: parseAsString.withDefault(''),
    typMaterialu: parseAsString.withDefault(''),
    tematNauki: parseAsString.withDefault(''),
    etapKursu: parseAsString.withDefault(''),
    typCeny: parseAsString.withDefault(''),
    poziomMaterialu: parseAsString.withDefault(''),
    czasMaterialu: parseAsString.withDefault(''),
    statusAutora: parseAsString.withDefault(''),
    dataPublikacji: parseAsString.withDefault(''),
    dataObowiazywania: parseAsString.withDefault(''),
    dataWeryfikacji: parseAsString.withDefault(''),
    zakres: parseAsString.withDefault(''),
    poziomWplywu: parseAsString.withDefault(''),
    alerty: parseAsString.withDefault(''),
    statusFirmy: parseAsString.withDefault(''),
    typPracy: parseAsString.withDefault(''),
    typUmowy: parseAsString.withDefault(''),
    trybPracy: parseAsString.withDefault(''),
    doswiadczenie: parseAsString.withDefault(''),
    wynagrodzenie: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('NEWEST'),
};

export const loadDriverZoneSearchParams = createPaginationLoader(
    driverZoneFilterParsers,
);

export const loadCareerCalculatorSearchParams = createLoader({
    cel: parseAsString.withDefault(''),
});
