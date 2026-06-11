import type { DriverZonePostFilterOptions } from '../../lib/schemas';
import { DriverZoneFilterSelect } from './DriverZoneFilterSelect';
import { legalAlertFilterOptions } from './options';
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

const MaterialSheetFilters = ({
    filterOptions,
    values,
    actions,
}: Omit<DriverZoneSheetFiltersProps, 'visibility'>) => {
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
                label="Temat nauki"
                placeholder="Temat nauki"
                options={filterOptions.learningCategories}
                value={values.tematNauki}
                onValueChange={actions.onLearningCategoryChange}
            />

            <DriverZoneFilterSelect
                label="Etap kursu"
                placeholder="Etap kursu"
                options={filterOptions.courseStages}
                value={values.etapKursu}
                onValueChange={actions.onCourseStageChange}
            />

            <DriverZoneFilterSelect
                label="Dostępność"
                placeholder="Dostępność"
                options={filterOptions.priceTypes}
                value={values.typCeny}
                onValueChange={actions.onPriceTypeChange}
            />

            <DriverZoneFilterSelect
                label="Poziom materiału"
                placeholder="Poziom"
                options={filterOptions.materialDifficultyLevels}
                value={values.poziomMaterialu}
                onValueChange={actions.onMaterialDifficultyLevelChange}
            />

            <DriverZoneFilterSelect
                label="Czas przerobienia"
                placeholder="Czas"
                options={filterOptions.materialDurationRanges}
                value={values.czasMaterialu}
                onValueChange={actions.onMaterialDurationRangeChange}
            />
        </>
    );
};

const LegalUpdateSheetFilters = ({
    filterOptions,
    values,
    actions,
}: Omit<DriverZoneSheetFiltersProps, 'visibility'>) => {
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

const JobOfferSheetFilters = ({
    filterOptions,
    values,
    actions,
}: Omit<DriverZoneSheetFiltersProps, 'visibility'>) => {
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
