import type { DriverZonePostFilterOptions } from '../../lib/schemas';
import { DriverZoneFilterSelect } from './DriverZoneFilterSelect';
import { JobOfferSheetFilters } from './sheet-filters/JobOfferSheetFilters';
import { LegalUpdateSheetFilters } from './sheet-filters/LegalUpdateSheetFilters';
import { MaterialSheetFilters } from './sheet-filters/MaterialSheetFilters';
import type {
    DriverZoneFilterActions,
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
} from './types';

interface DriverZoneSheetFiltersProps {
    filterOptions: DriverZonePostFilterOptions;
    values: DriverZoneFilterValues;
    actions: DriverZoneFilterActions;
    visibility: DriverZoneFilterVisibility;
}

export const DriverZoneSheetFilters = ({
    filterOptions,
    values,
    actions,
    visibility,
}: DriverZoneSheetFiltersProps) => {
    return (
        <>
            <DriverZoneFilterSelect
                label="Aktualność treści"
                placeholder="Aktualność treści"
                options={filterOptions.contentFreshnessStatuses}
                value={values.aktualnoscTresci}
                onValueChange={actions.onContentFreshnessStatusChange}
            />

            {visibility.showMaterialFilters && (
                <MaterialSheetFilters
                    filterOptions={filterOptions}
                    values={values}
                    actions={actions}
                />
            )}

            {visibility.showLegalUpdateFilters && (
                <LegalUpdateSheetFilters
                    filterOptions={filterOptions}
                    values={values}
                    actions={actions}
                />
            )}

            {visibility.showJobOfferFilters && (
                <JobOfferSheetFilters
                    filterOptions={filterOptions}
                    values={values}
                    actions={actions}
                />
            )}
        </>
    );
};
