import type { DriverZonePostFilterOptions } from '../../lib/schemas';
import { DriverZoneFilterSelect } from './DriverZoneFilterSelect';
import type {
    DriverZoneFilterActions,
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
    DriverZoneSortOptions,
} from './types';

interface DriverZoneInlineFiltersProps {
    filterOptions: DriverZonePostFilterOptions;
    values: DriverZoneFilterValues;
    actions: DriverZoneFilterActions;
    visibility: DriverZoneFilterVisibility;
    sortOptions: DriverZoneSortOptions;
}

export const DriverZoneInlineFilters = ({
    filterOptions,
    values,
    actions,
    visibility,
    sortOptions,
}: DriverZoneInlineFiltersProps) => {
    return (
        <>
            {visibility.showMaterialFilters && (
                <>
                    <DriverZoneFilterSelect
                        label="Kategoria prawa jazdy"
                        placeholder="Kategoria"
                        options={filterOptions.licenseCategories}
                        value={values.kategoria}
                        onValueChange={actions.onLicenseCategoryChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />

                    <DriverZoneFilterSelect
                        label="Typ materiału"
                        placeholder="Typ materiału"
                        options={filterOptions.materialTypes}
                        value={values.typMaterialu}
                        onValueChange={actions.onMaterialTypeChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />
                </>
            )}

            {visibility.showLegalUpdateFilters && (
                <>
                    <DriverZoneFilterSelect
                        label="Kategoria prawa jazdy"
                        placeholder="Kategoria"
                        options={filterOptions.licenseCategories}
                        value={values.kategoria}
                        onValueChange={actions.onLicenseCategoryChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />

                    <DriverZoneFilterSelect
                        label="Zakres aktualności"
                        placeholder="Zakres"
                        options={filterOptions.legalScopes}
                        value={values.zakres}
                        onValueChange={actions.onLegalScopeChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />
                </>
            )}

            {visibility.showJobOfferFilters && (
                <>
                    <DriverZoneFilterSelect
                        label="Miasto"
                        placeholder="Miasto"
                        options={filterOptions.cities}
                        value={values.miasto}
                        onValueChange={actions.onCityChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />

                    <DriverZoneFilterSelect
                        label="Typ pracy"
                        placeholder="Typ pracy"
                        options={filterOptions.jobOfferTypes}
                        value={values.typPracy}
                        onValueChange={actions.onJobOfferTypeChange}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />
                </>
            )}

            <DriverZoneFilterSelect
                label="Sortowanie"
                placeholder="Sortuj"
                options={sortOptions}
                value={values.sortowanie}
                onValueChange={actions.onSortChange}
                showClearOption={false}
                variant="inline"
                containerClassName="lg:max-w-56"
            />
        </>
    );
};
