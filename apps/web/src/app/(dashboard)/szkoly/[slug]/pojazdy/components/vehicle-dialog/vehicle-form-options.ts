import type { SelectOption } from '@/components/select';

import type { LicenseCategory } from '@/lib/category';

export const transmissionOptions: SelectOption[] = [
    { value: 'MANUAL', label: 'Manualna' },
    { value: 'AUTOMATIC', label: 'Automatyczna' },
];

export const vehicleStatusOptions: SelectOption[] = [
    { value: 'ACTIVE', label: 'Aktywny' },
    { value: 'SERVICE', label: 'Serwis' },
    { value: 'RETIRED', label: 'Wycofany' },
];

export const getVehicleLicenseCategoryOptions = (
    categories: LicenseCategory[],
): SelectOption[] =>
    categories.map((category) => ({
        value: category.code,
        label: `${category.code} · ${category.description}`,
    }));
