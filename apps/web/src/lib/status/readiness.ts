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
    // QA-DESIGN-042: an empty theory-attendance register used to read
    // "Niewymagane", the same label a genuinely inapplicable requirement
    // gets, which told the learner attendance did not concern them when the
    // truth was only that the school had not recorded anything yet. `pending`
    // gives it a distinct tone (and, via BADGE_VARIANT_ICON, the clock glyph)
    // instead of reusing the neutral "not required" tone.
    NO_DATA: { label: 'Brak danych ze szkoły', variant: 'pending' },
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
