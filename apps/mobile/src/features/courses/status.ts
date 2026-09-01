import { type CourseStatus } from './api';

// Parity with web lib/status/courses.ts (L26-DS-07): same labels, same tones.
// Lives here rather than beside a component, because both the course list and
// the course detail read it and neither owns it.
export const COURSE_STATUS: Record<
    CourseStatus,
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};
