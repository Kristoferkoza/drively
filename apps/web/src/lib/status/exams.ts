import type { BadgeVariant } from '@/components/ui/badge';

import type {
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
} from '@/lib/course-exams/schemas';
import { safeGet } from '@/utils/safe-get';

import type { StatusPresentation } from './presentation';

// Kind and type carry no badge tone: they name what the exam is, not how it
// went, so they are plain label maps rather than presentations.
const EXAM_KIND_LABEL: Record<CourseExamKind, string> = {
    INTERNAL: 'Wewnętrzny',
    STATE: 'WORD',
};

const EXAM_TYPE_LABEL: Record<CourseExamType, string> = {
    THEORY: 'Teoretyczny',
    PRACTICAL: 'Praktyczny',
};

const EXAM_STATUS: Record<CourseExamStatus, StatusPresentation> = {
    SCHEDULED: { label: 'Zaplanowany', variant: 'pending' },
    PASSED: { label: 'Zdany', variant: 'success' },
    FAILED: { label: 'Niezdany', variant: 'destructive' },
    // A cancelled exam still needs a new term, so it reads as something to act on.
    CANCELLED: { label: 'Odwołany', variant: 'warning' },
};

export const getCourseExamKindLabel = (kind: CourseExamKind): string =>
    safeGet(EXAM_KIND_LABEL, kind) ?? kind;

export const getCourseExamTypeLabel = (type: CourseExamType): string =>
    safeGet(EXAM_TYPE_LABEL, type) ?? type;

export const getCourseExamStatusLabel = (status: CourseExamStatus): string =>
    safeGet(EXAM_STATUS, status)?.label ?? status;

export const getCourseExamStatusVariant = (
    status: CourseExamStatus,
): BadgeVariant => safeGet(EXAM_STATUS, status)?.variant ?? 'secondary';
