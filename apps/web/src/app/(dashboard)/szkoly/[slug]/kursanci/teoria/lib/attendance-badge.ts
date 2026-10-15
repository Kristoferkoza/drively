import type { StatusPresentation } from '@/lib/status/presentation';

import type { TheorySession } from './schemas';

// A class still to come and one whose sheet is overdue must not share a badge.
export const getTheoryAttendanceBadge = (
    session: Pick<
        TheorySession,
        'attendanceOpen' | 'markedCount' | 'presentCount'
    >,
): StatusPresentation => {
    if (session.markedCount > 0) {
        return {
            label: `Obecnych: ${session.presentCount} z ${session.markedCount}`,
            variant: 'success',
        };
    }
    return session.attendanceOpen
        ? { label: 'Obecność do uzupełnienia', variant: 'warning' }
        : { label: 'Zaplanowane', variant: 'pending' };
};
