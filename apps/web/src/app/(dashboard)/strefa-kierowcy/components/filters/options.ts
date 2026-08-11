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

export const legalAlertFilterOptions: DriverZoneFilterOption[] = [
    { value: 'true', label: 'Tylko alerty' },
];

export const getDriverZoneSortOptions = (
    _kind: DriverZonePostKind,
): DriverZoneFilterOption[] => {
    return driverZoneDefaultSortOptions;
};

export const getDriverZoneFilterVisibility = (
    kind: DriverZonePostKind,
): DriverZoneFilterVisibility => ({
    showMaterialFilters: kind === 'EDUCATIONAL_MATERIAL',
    showLegalUpdateFilters: kind === 'LEGAL_UPDATE',
});
