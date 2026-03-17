import type { SelectOption } from "@/components/select";

export const roleOptions: SelectOption[] = [
    { label: 'Instruktor', value: 'instructor' },
    { label: 'Biuro', value: 'office' },
    { label: 'Administrator', value: 'admin' },
    { label: 'Właściciel', value: 'owner' },
];

export const sortByOptions: SelectOption[] = [
    { label: 'Nazwisko A-Z', value: 'name-asc' },
    { label: 'Nazwisko Z-A', value: 'name-desc' },
    { label: 'Rola', value: 'role' },
    { label: 'Najnowsi', value: 'newest' },
];

export const statusOptions: SelectOption[] = [
    { label: 'Aktywni', value: 'active' },
    { label: 'Oczekujący', value: 'pending' },
    { label: 'Zablokowani', value: 'blocked' },
];

export const accessOptions: SelectOption[] = [
    { label: 'Pełny dostęp', value: 'full' },
    { label: 'Ograniczony dostęp', value: 'limited' },
];
