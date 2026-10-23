import type { DriverZonePostFilterOptions } from '../../lib/schemas';
import { DriverZoneFilterSelect } from './DriverZoneFilterSelect';
import { driverZoneSortOptions } from './options';
import type {
    DriverZoneFilterSetterFor,
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
} from './types';

interface DriverZoneInlineFiltersProps {
    filterOptions: DriverZonePostFilterOptions;
    values: DriverZoneFilterValues;
    setFilter: DriverZoneFilterSetterFor;
    visibility: DriverZoneFilterVisibility;
}

export const DriverZoneInlineFilters = ({
    filterOptions,
    values,
    setFilter,
    visibility,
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
                        onValueChange={setFilter('kategoria')}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />

                    <DriverZoneFilterSelect
                        label="Typ materiału"
                        placeholder="Typ materiału"
                        options={filterOptions.materialTypes}
                        value={values.typMaterialu}
                        onValueChange={setFilter('typMaterialu')}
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
                        onValueChange={setFilter('kategoria')}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />

                    <DriverZoneFilterSelect
                        label="Zakres aktualności"
                        placeholder="Zakres"
                        options={filterOptions.legalScopes}
                        value={values.zakres}
                        onValueChange={setFilter('zakres')}
                        variant="inline"
                        containerClassName="hidden lg:block"
                    />
                </>
            )}

            <DriverZoneFilterSelect
                label="Sortowanie"
                placeholder="Sortuj"
                options={driverZoneSortOptions}
                value={values.sortowanie}
                onValueChange={setFilter('sortowanie')}
                showClearOption={false}
                variant="inline"
                containerClassName="lg:max-w-56"
            />
        </>
    );
};
