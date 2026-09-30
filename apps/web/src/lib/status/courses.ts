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

const COURSE_STATUS_ORDER: Record<CourseStatus, number> = {
    ACTIVE: 0,
    SUSPENDED: 1,
    INACTIVE: 2,
};

// A learner's courses, the running one first and then the newest start, the
// same on "Moje kursy" and on the profile's links.
export const sortCoursesByStatus = <
    TCourse extends { status: CourseStatus; startedAt: Date },
>(
    courses: readonly TCourse[],
): TCourse[] =>
    [...courses].sort((a, b) => {
        const byStatus =
            COURSE_STATUS_ORDER[a.status] - COURSE_STATUS_ORDER[b.status];
        if (byStatus !== 0) return byStatus;

        return b.startedAt.getTime() - a.startedAt.getTime();
    });
