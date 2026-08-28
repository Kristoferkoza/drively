import type { SelectOption } from '@/components/select';

import {
    getStaffStatusFilterLabel,
    type StaffStatusFilter,
} from '@/lib/status/staff';
import { DATA_SCOPE_LABELS, type DataScope } from '@/lib/work-permissions';

// Widest first, the order an owner scans the roster in. Pairs rather than a
// lookup, so the label comes from the shared map without indexing it by a
// variable the linter cannot prove safe.
const SCOPE_FILTER_ORDER: [DataScope, string][] = [
    ['school', DATA_SCOPE_LABELS.school],
    ['branches', DATA_SCOPE_LABELS.branches],
    ['own', DATA_SCOPE_LABELS.own],
];

// Replaces the four derived roles the filter used to offer (QA-WEB-036). Those
// were read back out of the permission map, so one unrelated key could move a
// person between them; the scope is a stored field and the roster can filter on
// it in SQL.
export const scopeOptions: SelectOption[] = SCOPE_FILTER_ORDER.map(
    ([value, label]) => ({ label, value }),
);

export const sortByOptions: SelectOption[] = [
    { label: 'Nazwisko A-Z', value: 'name-asc' },
    { label: 'Nazwisko Z-A', value: 'name-desc' },
    { label: 'Zakres danych', value: 'scope' },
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
