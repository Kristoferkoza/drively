import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export type StudentStatus = 'ACTIVE' | 'SUSPENDED' | 'INACTIVE';

export const studentStatusValues = [
    'ACTIVE',
    'SUSPENDED',
    'INACTIVE',
] as const satisfies StudentStatus[];

const STUDENT_STATUS: Record<StudentStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export const getStudentStatusLabel = (status: StudentStatus): string =>
    safeGet(STUDENT_STATUS, status)?.label ?? status;

export const getStudentStatusVariant = (status: StudentStatus): BadgeVariant =>
    safeGet(STUDENT_STATUS, status)?.variant ?? 'secondary';
