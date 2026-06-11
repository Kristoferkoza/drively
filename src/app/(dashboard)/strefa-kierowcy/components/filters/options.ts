import type {
    DriverZoneFilterOption,
    DriverZonePostKind,
} from '../../lib/schemas';
import type { DriverZoneFilterVisibility } from './types';

const driverZoneDefaultSortOptions: DriverZoneFilterOption[] = [
    { value: 'NEWEST', label: 'Najnowsze' },
    { value: 'FEATURED', label: 'Polecane' },
    { value: 'POPULAR', label: 'Najpopularniejsze' },
];

const driverZoneEducationalMaterialSortOptions: DriverZoneFilterOption[] = [
    ...driverZoneDefaultSortOptions,
    { value: 'HIGHEST_RATED', label: 'Najwyżej oceniane' },
];

export const legalAlertFilterOptions: DriverZoneFilterOption[] = [
    { value: 'true', label: 'Tylko alerty' },
];

export const getDriverZoneSortOptions = (
    kind: DriverZonePostKind,
): DriverZoneFilterOption[] => {
    if (kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneEducationalMaterialSortOptions;
    }

    return driverZoneDefaultSortOptions;
};

export const getDriverZoneFilterVisibility = (
    kind: DriverZonePostKind,
): DriverZoneFilterVisibility => ({
    showMaterialFilters: kind === 'EDUCATIONAL_MATERIAL',
    showLegalUpdateFilters: kind === 'LEGAL_UPDATE',
    showJobOfferFilters: kind === 'JOB_OFFER',
});
