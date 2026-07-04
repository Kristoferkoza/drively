import { DriverZoneFilterSelect } from '../DriverZoneFilterSelect';
import type { DriverZoneSheetFilterGroupProps } from './types';

const MaterialSheetFilters = ({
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
                label="Typ materiału"
                placeholder="Typ materiału"
                options={filterOptions.materialTypes}
                value={values.typMaterialu}
                onValueChange={actions.onMaterialTypeChange}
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

            <DriverZoneFilterSelect
                label="Status autora"
                placeholder="Status autora"
                options={filterOptions.authorVerificationStatuses}
                value={values.statusAutora}
                onValueChange={actions.onAuthorVerificationStatusChange}
            />
        </>
    );
};

export { MaterialSheetFilters };
