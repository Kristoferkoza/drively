import { safeGet } from '@/utils/safe-get';

import type {
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../../lib/schemas';
import { DriverZoneFilterSelect } from './DriverZoneFilterSelect';
import { getSheetFilterFields } from './helpers';
import type {
    DriverZoneFilterSetterFor,
    DriverZoneFilterValues,
} from './types';

interface DriverZoneSheetFiltersProps {
    kind: DriverZonePostKind;
    filterOptions: DriverZonePostFilterOptions;
    values: DriverZoneFilterValues;
    setFilter: DriverZoneFilterSetterFor;
}

export const DriverZoneSheetFilters = ({
    kind,
    filterOptions,
    values,
    setFilter,
}: DriverZoneSheetFiltersProps) => {
    return (
        <>
            {getSheetFilterFields(kind).map((field) => (
                <DriverZoneFilterSelect
                    key={field.key}
                    label={field.label}
                    placeholder={field.placeholder}
                    options={field.options(filterOptions)}
                    value={safeGet(values, field.key) ?? ''}
                    onValueChange={setFilter(field.key)}
                />
            ))}
        </>
    );
};
