import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseReadinessItemStatus,
    CourseReadinessStatus,
} from '@/lib/course-readiness/schemas';
import { safeGet } from '@/utils/safeGet';

import type { StatusPresentation } from './presentation';

// The overall readiness status is rendered as a tone next to its own copy, so
// it needs no label of its own.
const READINESS_VARIANT: Record<CourseReadinessStatus, BadgeVariant> = {
    READY_FOR_PRACTICAL_EXAM: 'success',
    MISSING_DOCUMENTS: 'warning',
    MISSING_LESSONS: 'pending',
    IN_PROGRESS: 'primary',
};

const READINESS_ITEM: Record<CourseReadinessItemStatus, StatusPresentation> = {
    COMPLETED: { label: 'Spełnione', variant: 'success' },
    MISSING: { label: 'Brakuje', variant: 'warning' },
    NOT_REQUIRED: { label: 'Niewymagane', variant: 'secondary' },
};

export const getReadinessStatusVariant = (
    status: CourseReadinessStatus,
): BadgeVariant => safeGet(READINESS_VARIANT, status) ?? 'secondary';

export const getReadinessItemStatusLabel = (
    status: CourseReadinessItemStatus,
): string => safeGet(READINESS_ITEM, status)?.label ?? status;

export const getReadinessItemStatusVariant = (
    status: CourseReadinessItemStatus,
): BadgeVariant => safeGet(READINESS_ITEM, status)?.variant ?? 'secondary';
