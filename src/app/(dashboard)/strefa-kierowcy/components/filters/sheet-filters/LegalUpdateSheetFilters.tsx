import { DriverZoneFilterSelect } from '../DriverZoneFilterSelect';
import { legalAlertFilterOptions } from '../options';
import type { DriverZoneSheetFilterGroupProps } from './types';

const LegalUpdateSheetFilters = ({
    filterOptions,
    values,
    actions,
}: DriverZoneSheetFilterGroupProps) => {
    return (
        <>
            <DriverZoneFilterSelect
                label="Tag"
                placeholder="Tag"
                options={filterOptions.tags}
                value={values.tag}
                onValueChange={actions.onTagChange}
            />

            <DriverZoneFilterSelect
                label="Miasto"
                placeholder="Miasto"
                options={filterOptions.cities}
                value={values.miasto}
                onValueChange={actions.onCityChange}
            />

            <DriverZoneFilterSelect
                label="Poziom wpływu"
                placeholder="Poziom wpływu"
                options={filterOptions.legalImpactLevels}
                value={values.poziomWplywu}
                onValueChange={actions.onLegalImpactLevelChange}
            />

            <DriverZoneFilterSelect
                label="Alerty"
                placeholder="Alerty"
                options={legalAlertFilterOptions}
                value={values.alerty}
                onValueChange={actions.onLegalAlertOnlyChange}
            />
        </>
    );
};

export { LegalUpdateSheetFilters };
