import { type Student } from './api';

// Parity with web lib/status/students.ts (L26-DS-07): a student in SUSPENDED
// state is "Wstrzymany" (unlike a course, which is "Zawieszony"). It lives in
// its own module because the roster row and the learner's card both read it,
// and neither of them owns it.
export const STUDENT_STATUS: Record<
    Student['status'],
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};
