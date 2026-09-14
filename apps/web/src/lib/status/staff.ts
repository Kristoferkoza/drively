import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export type StaffStatus = 'ACTIVE' | 'INACTIVE';
export type StaffStatusFilter = 'active' | 'inactive';

const STAFF_STATUS: Record<StaffStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    INACTIVE: { label: 'Nieaktywny', variant: 'secondary' },
};

// The filter chip names a group of people, so it reads in the plural and keys
// off the query value rather than off the member status.
const STAFF_STATUS_FILTER_LABEL: Record<StaffStatusFilter, string> = {
    active: 'Aktywni',
    inactive: 'Nieaktywni',
};

export const getStaffStatusLabel = (status: StaffStatus): string =>
    safeGet(STAFF_STATUS, status)?.label ?? status;

export const getStaffStatusVariant = (status: StaffStatus): BadgeVariant =>
    safeGet(STAFF_STATUS, status)?.variant ?? 'secondary';

export const getStaffStatusFilterLabel = (status: StaffStatusFilter): string =>
    safeGet(STAFF_STATUS_FILTER_LABEL, status) ?? status;
