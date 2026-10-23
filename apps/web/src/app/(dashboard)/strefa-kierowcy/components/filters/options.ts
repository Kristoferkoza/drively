import type {
    DriverZoneFilterOption,
    DriverZonePostFilterOptions,
    DriverZonePostKind,
} from '../../lib/schemas';
import type {
    DriverZoneFilterValues,
    DriverZoneFilterVisibility,
} from './types';

export const driverZoneSortOptions: readonly DriverZoneFilterOption[] = [
    { value: 'NEWEST', label: 'Najnowsze' },
    { value: 'FEATURED', label: 'Polecane' },
    { value: 'POPULAR', label: 'Najpopularniejsze' },
];

const legalAlertFilterOptions: DriverZoneFilterOption[] = [
    { value: 'true', label: 'Tylko alerty' },
];

interface DriverZoneSheetFilterField {
    key: keyof DriverZoneFilterValues;
    label: string;
    placeholder: string;
    options: (
        filterOptions: DriverZonePostFilterOptions,
    ) => readonly DriverZoneFilterOption[];
}

const contentFreshnessField: DriverZoneSheetFilterField = {
    key: 'aktualnoscTresci',
    label: 'Aktualność treści',
    placeholder: 'Aktualność treści',
    options: (filterOptions) => filterOptions.contentFreshnessStatuses,
};

const licenseCategoryField: DriverZoneSheetFilterField = {
    key: 'kategoria',
    label: 'Kategoria prawa jazdy',
    placeholder: 'Kategoria',
    options: (filterOptions) => filterOptions.licenseCategories,
};

const tagField: DriverZoneSheetFilterField = {
    key: 'tag',
    label: 'Tag',
    placeholder: 'Tag',
    options: (filterOptions) => filterOptions.tags,
};

const cityField: DriverZoneSheetFilterField = {
    key: 'miasto',
    label: 'Miasto',
    placeholder: 'Miasto',
    options: (filterOptions) => filterOptions.cities,
};

// The sheet renders these in order, its badge counts them and its clear button empties them.
export const SHEET_FILTER_FIELDS: Record<
    DriverZonePostKind,
    readonly DriverZoneSheetFilterField[]
> = {
    EDUCATIONAL_MATERIAL: [
        contentFreshnessField,
        licenseCategoryField,
        {
            key: 'typMaterialu',
            label: 'Typ materiału',
            placeholder: 'Typ materiału',
            options: (filterOptions) => filterOptions.materialTypes,
        },
        tagField,
        cityField,
        {
            key: 'tematNauki',
            label: 'Temat nauki',
            placeholder: 'Temat nauki',
            options: (filterOptions) => filterOptions.learningCategories,
        },
        {
            key: 'etapKursu',
            label: 'Etap kursu',
            placeholder: 'Etap kursu',
            options: (filterOptions) => filterOptions.courseStages,
        },
        {
            key: 'poziomMaterialu',
            label: 'Poziom materiału',
            placeholder: 'Poziom',
            options: (filterOptions) => filterOptions.materialDifficultyLevels,
        },
        {
            key: 'czasMaterialu',
            label: 'Czas przerobienia',
            placeholder: 'Czas',
            options: (filterOptions) => filterOptions.materialDurationRanges,
        },
        {
            key: 'statusAutora',
            label: 'Status autora',
            placeholder: 'Status autora',
            options: (filterOptions) =>
                filterOptions.authorVerificationStatuses,
        },
    ],
    LEGAL_UPDATE: [
        contentFreshnessField,
        licenseCategoryField,
        {
            key: 'zakres',
            label: 'Zakres aktualności',
            placeholder: 'Zakres',
            options: (filterOptions) => filterOptions.legalScopes,
        },
        tagField,
        cityField,
        {
            key: 'poziomWplywu',
            label: 'Poziom wpływu',
            placeholder: 'Poziom wpływu',
            options: (filterOptions) => filterOptions.legalImpactLevels,
        },
        {
            key: 'alerty',
            label: 'Alerty',
            placeholder: 'Alerty',
            options: () => legalAlertFilterOptions,
        },
        {
            key: 'dataPublikacji',
            label: 'Data publikacji',
            placeholder: 'Data publikacji',
            options: (filterOptions) => filterOptions.publishedAtRanges,
        },
        {
            key: 'dataObowiazywania',
            label: 'Data obowiązywania',
            placeholder: 'Data obowiązywania',
            options: (filterOptions) => filterOptions.effectiveFromRanges,
        },
        {
            key: 'dataWeryfikacji',
            label: 'Data weryfikacji',
            placeholder: 'Data weryfikacji',
            options: (filterOptions) => filterOptions.lastVerifiedAtRanges,
        },
    ],
};

export const getDriverZoneFilterVisibility = (
    kind: DriverZonePostKind,
): DriverZoneFilterVisibility => ({
    showMaterialFilters: kind === 'EDUCATIONAL_MATERIAL',
    showLegalUpdateFilters: kind === 'LEGAL_UPDATE',
});
