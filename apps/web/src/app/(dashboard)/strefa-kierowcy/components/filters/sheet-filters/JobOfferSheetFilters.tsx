import { DriverZoneFilterSelect } from '../DriverZoneFilterSelect';
import type { DriverZoneSheetFilterGroupProps } from './types';

const JobOfferSheetFilters = ({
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
                label="Miasto"
                placeholder="Miasto"
                options={filterOptions.cities}
                value={values.miasto}
                onValueChange={actions.onCityChange}
            />

            <DriverZoneFilterSelect
                label="Typ pracy"
                placeholder="Typ pracy"
                options={filterOptions.jobOfferTypes}
                value={values.typPracy}
                onValueChange={actions.onJobOfferTypeChange}
            />

            <DriverZoneFilterSelect
                label="Tag"
                placeholder="Tag"
                options={filterOptions.tags}
                value={values.tag}
                onValueChange={actions.onTagChange}
            />

            <DriverZoneFilterSelect
                label="Status firmy"
                placeholder="Status firmy"
                options={filterOptions.employerVerificationStatuses}
                value={values.statusFirmy}
                onValueChange={actions.onEmployerVerificationStatusChange}
            />

            <DriverZoneFilterSelect
                label="Typ umowy"
                placeholder="Typ umowy"
                options={filterOptions.jobContractTypes}
                value={values.typUmowy}
                onValueChange={actions.onJobContractTypeChange}
            />

            <DriverZoneFilterSelect
                label="Tryb pracy"
                placeholder="Tryb pracy"
                options={filterOptions.jobWorkModes}
                value={values.trybPracy}
                onValueChange={actions.onJobWorkModeChange}
            />

            <DriverZoneFilterSelect
                label="Doświadczenie"
                placeholder="Doświadczenie"
                options={filterOptions.jobExperienceLevels}
                value={values.doswiadczenie}
                onValueChange={actions.onJobExperienceLevelChange}
            />

            <DriverZoneFilterSelect
                label="Wynagrodzenie"
                placeholder="Wynagrodzenie"
                options={filterOptions.jobSalaryRanges}
                value={values.wynagrodzenie}
                onValueChange={actions.onJobSalaryRangeChange}
            />
        </>
    );
};

export { JobOfferSheetFilters };
