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
                label="Kategoria prawa jazdy"
                placeholder="Kategoria"
                options={filterOptions.licenseCategories}
                value={values.kategoria}
                onValueChange={actions.onLicenseCategoryChange}
            />

            <DriverZoneFilterSelect
                label="Zakres aktualności"
                placeholder="Zakres"
                options={filterOptions.legalScopes}
                value={values.zakres}
                onValueChange={actions.onLegalScopeChange}
            />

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

            <DriverZoneFilterSelect
                label="Data publikacji"
                placeholder="Data publikacji"
                options={filterOptions.publishedAtRanges}
                value={values.dataPublikacji}
                onValueChange={actions.onPublishedAtRangeChange}
            />

            <DriverZoneFilterSelect
                label="Data obowiązywania"
                placeholder="Data obowiązywania"
                options={filterOptions.effectiveFromRanges}
                value={values.dataObowiazywania}
                onValueChange={actions.onEffectiveFromRangeChange}
            />

            <DriverZoneFilterSelect
                label="Data weryfikacji"
                placeholder="Data weryfikacji"
                options={filterOptions.lastVerifiedAtRanges}
                value={values.dataWeryfikacji}
                onValueChange={actions.onLastVerifiedAtRangeChange}
            />
        </>
    );
};

export { LegalUpdateSheetFilters };
