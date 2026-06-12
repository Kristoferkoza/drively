import type { DriverZonePostFilterOptions } from '../../../lib/schemas';
import type { DriverZoneFilterActions, DriverZoneFilterValues } from '../types';

interface DriverZoneSheetFilterGroupProps {
    filterOptions: DriverZonePostFilterOptions;
    values: DriverZoneFilterValues;
    actions: DriverZoneFilterActions;
}

export type { DriverZoneSheetFilterGroupProps };
