import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CoursePaymentStatus,
    CourseReviewStatus,
    CourseStatus,
} from './schemas';

export const COURSE_STATUS_META: Record<
    CourseStatus,
    { label: string; badgeVariant: BadgeVariant; isActiveStyle?: boolean }
> = {
    ACTIVE: { label: 'Aktywny', badgeVariant: 'success', isActiveStyle: true },
    SUSPENDED: { label: 'Zawieszony', badgeVariant: 'warning' },
    INACTIVE: { label: 'Zakończony', badgeVariant: 'default' },
};

export const COURSE_STATUS_ORDER: Record<CourseStatus, number> = {
    ACTIVE: 0,
    SUSPENDED: 1,
    INACTIVE: 2,
};

export const PAYMENT_STATUS_META: Record<
    CoursePaymentStatus,
    { label: string; badgeVariant: BadgeVariant }
> = {
    SUCCEEDED: { label: 'Opłacony', badgeVariant: 'success' },
    FAILED: { label: 'Odrzucona', badgeVariant: 'destructive' },
};

export const COURSE_REVIEW_STATUS_META: Record<
    CourseReviewStatus,
    { label: string; badgeVariant: BadgeVariant }
> = {
    PENDING: { label: 'Oczekuje na moderację', badgeVariant: 'pending' },
    PUBLIC: { label: 'Publiczna', badgeVariant: 'success' },
    HIDDEN: { label: 'Ukryta', badgeVariant: 'warning' },
};
