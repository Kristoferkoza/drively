import { type Student } from './api';

// Parity with the web status map: a student in the suspended state takes a different
// word from a course in it. Its own module because the roster row and the learner's
// card both read it, and neither owns it.
export const STUDENT_STATUS: Record<
    Student['status'],
    { label: string; variant: 'success' | 'warning' | 'default' }
> = {
    ACTIVE: { label: 'Aktywny', variant: 'success' },
    SUSPENDED: { label: 'Wstrzymany', variant: 'warning' },
    INACTIVE: { label: 'Zakończony', variant: 'default' },
};
