import { createLoader, parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

export const loadDriverZoneSearchParams = createPaginationLoader({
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
});

export const loadCareerCalculatorSearchParams = createLoader({
    cel: parseAsString.withDefault(''),
});
