import { type Student } from './api';

// Parity with web lib/status/courses.ts, which the panel reads for learners
// too: a learner's status is the status of their course, so it takes the same
// word. Its own module because the roster row and the learner's card both read
// it, and neither owns it; validate-status-label-parity.mjs pins both sides.
export const STUDENT_STATUS: Record<
    Student['status'],
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Zawieszony', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};
