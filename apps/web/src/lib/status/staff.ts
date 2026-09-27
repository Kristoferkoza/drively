import { safeGet } from '@/utils/safe-get';

export type StaffStatusFilter = 'active' | 'inactive';

// The filter chip names a group of people, so it reads in the plural and keys
// off the query value rather than off the member status.
const STAFF_STATUS_FILTER_LABEL: Record<StaffStatusFilter, string> = {
    active: 'Aktywni',
    inactive: 'Nieaktywni',
};

export const getStaffStatusFilterLabel = (status: StaffStatusFilter): string =>
    safeGet(STAFF_STATUS_FILTER_LABEL, status) ?? status;
