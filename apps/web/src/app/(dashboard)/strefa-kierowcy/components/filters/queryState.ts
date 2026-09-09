import { parseAsIndex } from 'nuqs';

import { driverZoneFilterParsers } from '../../lib/searchParams';

/** `strona` is the one key the server reads through the pagination loader, not the filter contract. */
export const driverZoneQueryParsers = {
    ...driverZoneFilterParsers,
    strona: parseAsIndex.withDefault(0),
};
