import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import { courseStatusSchema, type CourseStatus } from './courses';
import type { StatusPresentation } from './presentation';

// A learner's status is the status of their course, read off the same wire values.
export type StudentStatus = CourseStatus;

export const studentStatusValues = courseStatusSchema.options;

const STUDENT_STATUS: Record<StudentStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export const getStudentStatusLabel = (status: StudentStatus): string =>
    safeGet(STUDENT_STATUS, status)?.label ?? status;

export const getStudentStatusVariant = (status: StudentStatus): BadgeVariant =>
    safeGet(STUDENT_STATUS, status)?.variant ?? 'secondary';
