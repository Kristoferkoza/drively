import type { inferParserType } from 'nuqs/server';

import type { driverZoneFilterParsers } from '../../lib/searchParams';

export type DriverZoneFilterSetter = (value: string | null) => void;

// The names are the URL's, so they come from its parsers, not from a second list.
export type DriverZoneFilterValues = Omit<
    inferParserType<typeof driverZoneFilterParsers>,
    'szukaj'
>;

export type DriverZoneFilterSetterFor = (
    key: keyof DriverZoneFilterValues,
) => DriverZoneFilterSetter;

export interface DriverZoneFilterVisibility {
    showMaterialFilters: boolean;
    showLegalUpdateFilters: boolean;
}
