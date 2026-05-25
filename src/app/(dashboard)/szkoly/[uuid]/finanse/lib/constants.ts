import { licenseCategories } from '@/lib/category';
import type { SelectOption } from '@/components/select';

export const financeStatusOptions: SelectOption[] = [
    { value: 'SUCCEEDED', label: 'Opłacone' },
    { value: 'FAILED', label: 'Odrzucone' },
    { value: 'MISSING', label: 'Brak płatności' },
];

export const financeCategoryOptions: SelectOption[] = licenseCategories.map(
    (category) => ({
        value: category.code,
        label: category.code,
    }),
);
