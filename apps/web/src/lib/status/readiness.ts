import { z } from 'zod';

import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseReadinessItemStatus,
    CourseReadinessStatus,
} from '@/lib/course-readiness/schemas';
import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

// Whether a learner waiting for an instructor has their paperwork in order.
export const formalitiesStatusSchema = z.enum([
    'READY',
    'MISSING_DOCUMENTS',
    'NEEDS_CORRECTION',
]);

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
    // An empty attendance register used to read the same as a genuinely
    // inapplicable requirement, telling the learner it did not concern them. This
    // gets its own tone and, through BADGE_VARIANT_ICON, the clock glyph.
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
