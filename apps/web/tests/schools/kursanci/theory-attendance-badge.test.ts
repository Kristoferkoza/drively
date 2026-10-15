import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getTheoryAttendanceBadge } from '@/app/(dashboard)/szkoly/[slug]/kursanci/teoria/lib/attendance-badge';

describe('getTheoryAttendanceBadge', () => {
    it('shows the turnout once attendance is recorded', () => {
        assert.deepEqual(
            getTheoryAttendanceBadge({
                attendanceOpen: true,
                markedCount: 4,
                presentCount: 3,
            }),
            { label: 'Obecnych: 3 z 4', variant: 'success' },
        );
    });

    it('calls a class still to come planned', () => {
        assert.deepEqual(
            getTheoryAttendanceBadge({
                attendanceOpen: false,
                markedCount: 0,
                presentCount: 0,
            }),
            { label: 'Zaplanowane', variant: 'pending' },
        );
    });

    it('warns about a held class with no attendance recorded', () => {
        assert.deepEqual(
            getTheoryAttendanceBadge({
                attendanceOpen: true,
                markedCount: 0,
                presentCount: 0,
            }),
            { label: 'Obecność do uzupełnienia', variant: 'warning' },
        );
    });
});
