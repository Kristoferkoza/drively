import { parseAsIndex } from 'nuqs';

import { driverZoneFilterParsers } from '../../lib/searchParams';

/**
 * The filter parsers plus the page index the client owns. The server reads the
 * page through the shared pagination loader, so it is the only key that is not
 * part of the filter contract itself.
 */
export const driverZoneQueryParsers = {
    ...driverZoneFilterParsers,
    strona: parseAsIndex.withDefault(0),
};
