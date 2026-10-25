import { type BadgeVariant } from '@/components/ui';

import { type CourseExamStatus, type CourseStatus } from './api';

// Parity with web lib/status/courses.ts: same labels, same tones.
// Lives here rather than beside a component, because both the course list and
// the course detail read it and neither owns it.
export const COURSE_STATUS: Record<
    CourseStatus,
    { label: string; variant: BadgeVariant }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};

// Parity with web lib/status/exams.ts: the same four words. A copy inside the
// exam screen had already drifted to "Anulowany", which is why this is named
// and pinned by validate-status-label-parity.mjs. Tones stay on web: the phone
// prints the status as text in a row, not as a badge.
export const EXAM_STATUS: Record<CourseExamStatus, string> = {
    SCHEDULED: 'Zaplanowany',
    PASSED: 'Zdany',
    FAILED: 'Niezdany',
    CANCELLED: 'Odwołany',
};
