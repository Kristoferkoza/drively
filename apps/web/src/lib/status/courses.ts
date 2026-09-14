import { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';

import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

export const courseStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE']);
export type CourseStatus = z.infer<typeof courseStatusSchema>;

const COURSE_STATUS: Record<CourseStatus, StatusPresentation> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

export const getCourseStatusLabel = (status: CourseStatus): string =>
    safeGet(COURSE_STATUS, status)?.label ?? status;

export const getCourseStatusVariant = (status: CourseStatus): BadgeVariant =>
    safeGet(COURSE_STATUS, status)?.variant ?? 'secondary';

export const isActiveCourseStatus = (status: CourseStatus): boolean =>
    status === 'ACTIVE';
