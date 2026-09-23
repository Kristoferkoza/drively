import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export type StaffStatusFilter = 'active' | 'inactive';

// The roster row carries `isActive`; the five-state membership status lives on
// the detail card only. Named so validate-status-label-parity.mjs can hold the
// mobile roster to the same two words.
const STAFF_STATUS: Record<'ACTIVE' | 'INACTIVE', StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    INACTIVE: { label: 'Nieaktywny', variant: 'secondary' },
};

// The filter chip names a group of people, so it reads in the plural and keys
// off the query value rather than off the member status.
const STAFF_STATUS_FILTER_LABEL: Record<StaffStatusFilter, string> = {
    active: 'Aktywni',
    inactive: 'Nieaktywni',
};

export const getStaffStatusLabel = (isActive: boolean): string =>
    STAFF_STATUS[isActive ? 'ACTIVE' : 'INACTIVE'].label;

export const getStaffStatusVariant = (isActive: boolean): BadgeVariant =>
    STAFF_STATUS[isActive ? 'ACTIVE' : 'INACTIVE'].variant;

export const getStaffStatusFilterLabel = (status: StaffStatusFilter): string =>
    safeGet(STAFF_STATUS_FILTER_LABEL, status) ?? status;
