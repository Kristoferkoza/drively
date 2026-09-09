import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

// What the driver-zone URL carries, defined once: two copies drifting produce no
// error, only a page rendering one filter state while the widget claims another.
// Parsers come from `nuqs/server`, so this stays importable from both sides.
export const driverZoneFilterParsers = {
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    aktualnoscTresci: parseAsString.withDefault(''),
    tag: parseAsString.withDefault(''),
    miasto: parseAsString.withDefault(''),
    typMaterialu: parseAsString.withDefault(''),
    tematNauki: parseAsString.withDefault(''),
    etapKursu: parseAsString.withDefault(''),
    poziomMaterialu: parseAsString.withDefault(''),
    czasMaterialu: parseAsString.withDefault(''),
    statusAutora: parseAsString.withDefault(''),
    dataPublikacji: parseAsString.withDefault(''),
    dataObowiazywania: parseAsString.withDefault(''),
    dataWeryfikacji: parseAsString.withDefault(''),
    zakres: parseAsString.withDefault(''),
    poziomWplywu: parseAsString.withDefault(''),
    alerty: parseAsString.withDefault(''),
    sortowanie: parseAsString.withDefault('NEWEST'),
};

export const loadDriverZoneSearchParams = createPaginationLoader(
    driverZoneFilterParsers,
);
