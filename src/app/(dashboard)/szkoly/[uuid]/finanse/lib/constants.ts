import type { SelectOption } from '@/components/select';

export const financeStatusOptions: SelectOption[] = [
    { value: 'SUCCEEDED', label: 'Opłacone' },
    { value: 'FAILED', label: 'Odrzucone' },
    { value: 'MISSING', label: 'Brak płatności' },
];
