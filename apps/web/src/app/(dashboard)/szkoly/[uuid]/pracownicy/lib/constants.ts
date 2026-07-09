import type { SelectOption } from '@/components/select';

import {
    getStaffStatusFilterLabel,
    type StaffStatusFilter,
} from '@/lib/status/staff';

export const roleOptions: SelectOption[] = [
    { label: 'Instruktor', value: 'instructor' },
    { label: 'Biuro', value: 'office' },
    { label: 'Manager', value: 'manager' },
    { label: 'Administrator', value: 'admin' },
    { label: 'Właściciel', value: 'owner' },
];

export const sortByOptions: SelectOption[] = [
    { label: 'Nazwisko A-Z', value: 'name-asc' },
    { label: 'Nazwisko Z-A', value: 'name-desc' },
    { label: 'Rola', value: 'role' },
    { label: 'Najnowsi', value: 'newest' },
];

const statusFilterValues = [
    'active',
    'inactive',
] as const satisfies StaffStatusFilter[];

export const statusOptions: SelectOption[] = statusFilterValues.map(
    (value) => ({
        label: getStaffStatusFilterLabel(value),
        value,
    }),
);

export const accessOptions: SelectOption[] = [
    { label: 'Pełny dostęp', value: 'full' },
    { label: 'Ograniczony dostęp', value: 'limited' },
];
