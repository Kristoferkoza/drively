import type { SelectOption } from '@/components/select';

import {
    getStaffStatusFilterLabel,
    type StaffStatusFilter,
} from '@/lib/status/staff';

// Matches the four roles a permission set can resolve to (`resolve_role_slug`
// in the backend), owner > manager > office > instructor. There is no
// "administrator" tier: it used to be a free-text `position` value nothing in
// the panel could ever write, so the filter always returned zero results
// (QA-WEB-036).
export const roleOptions: SelectOption[] = [
    { label: 'Instruktor', value: 'instructor' },
    { label: 'Biuro', value: 'office' },
    { label: 'Manager', value: 'manager' },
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
