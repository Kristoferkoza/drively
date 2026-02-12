import type { BadgeVariant } from '@/components/ui/badge';

import type { CourseStatus } from './schemas';

export const COURSE_STATUS_ORDER: Record<CourseStatus, number> = {
    ACTIVE: 0,
    SUSPENDED: 1,
    INACTIVE: 2,
};

export const COURSE_STATUS_META: Record<
    CourseStatus,
    { label: string; badgeVariant: BadgeVariant; isActiveStyle?: boolean }
> = {
    ACTIVE: { label: 'Aktywny', badgeVariant: 'success', isActiveStyle: true },
    SUSPENDED: { label: 'Zawieszony', badgeVariant: 'warning' },
    INACTIVE: { label: 'Zakończony', badgeVariant: 'default' },
};

export const MAX_VISIBLE_PERMISSIONS = 3;
