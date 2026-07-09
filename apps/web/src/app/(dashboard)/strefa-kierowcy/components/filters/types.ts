import type { DriverZoneFilterOption } from '../../lib/schemas';

export type DriverZoneFilterSetter = (value: string | null) => void;

export interface DriverZoneFilterValues {
    kategoria: string;
    aktualnoscTresci: string;
    tag: string;
    miasto: string;
    typMaterialu: string;
    tematNauki: string;
    etapKursu: string;
    typCeny: string;
    poziomMaterialu: string;
    czasMaterialu: string;
    statusAutora: string;
    dataPublikacji: string;
    dataObowiazywania: string;
    dataWeryfikacji: string;
    zakres: string;
    poziomWplywu: string;
    alerty: string;
    statusFirmy: string;
    typPracy: string;
    typUmowy: string;
    trybPracy: string;
    doswiadczenie: string;
    wynagrodzenie: string;
    sortowanie: string;
}

export interface DriverZoneFilterActions {
    onLicenseCategoryChange: DriverZoneFilterSetter;
    onContentFreshnessStatusChange: DriverZoneFilterSetter;
    onTagChange: DriverZoneFilterSetter;
    onCityChange: DriverZoneFilterSetter;
    onMaterialTypeChange: DriverZoneFilterSetter;
    onLearningCategoryChange: DriverZoneFilterSetter;
    onCourseStageChange: DriverZoneFilterSetter;
    onPriceTypeChange: DriverZoneFilterSetter;
    onMaterialDifficultyLevelChange: DriverZoneFilterSetter;
    onMaterialDurationRangeChange: DriverZoneFilterSetter;
    onAuthorVerificationStatusChange: DriverZoneFilterSetter;
    onPublishedAtRangeChange: DriverZoneFilterSetter;
    onEffectiveFromRangeChange: DriverZoneFilterSetter;
    onLastVerifiedAtRangeChange: DriverZoneFilterSetter;
    onLegalScopeChange: DriverZoneFilterSetter;
    onLegalImpactLevelChange: DriverZoneFilterSetter;
    onLegalAlertOnlyChange: DriverZoneFilterSetter;
    onEmployerVerificationStatusChange: DriverZoneFilterSetter;
    onJobOfferTypeChange: DriverZoneFilterSetter;
    onJobContractTypeChange: DriverZoneFilterSetter;
    onJobWorkModeChange: DriverZoneFilterSetter;
    onJobExperienceLevelChange: DriverZoneFilterSetter;
    onJobSalaryRangeChange: DriverZoneFilterSetter;
    onSortChange: DriverZoneFilterSetter;
}

export interface DriverZoneFilterVisibility {
    showMaterialFilters: boolean;
    showLegalUpdateFilters: boolean;
    showJobOfferFilters: boolean;
}

export type DriverZoneSortOptions = readonly DriverZoneFilterOption[];
