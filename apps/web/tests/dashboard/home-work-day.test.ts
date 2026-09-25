import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    hasOverdueWork,
    type WorkDayEntry,
} from '@/app/(dashboard)/strona-glowna/lib/work-day';

const entry = (overrides: Partial<WorkDayEntry> = {}): WorkDayEntry => ({
    schoolUuid: '00000000-0000-0000-0000-000000000001',
    schoolSlug: 'osk-demo',
    schoolName: 'OSK Demo',
    lessonsToday: 0,
    nextLessonAt: null,
    outstandingDocumentation: 0,
    overdueDocumentation: 0,
    activeStudents: 0,
    ...overrides,
});

describe('what counts as work running late', () => {
    it('treats documentation waiting on this person as late', () => {
        assert.equal(
            hasOverdueWork([entry({ outstandingDocumentation: 2 })]),
            true,
        );
    });

    it('does not call a full day of lessons late', () => {
        // A busy day is not an overdue one, and the home screen must not
        // reorder itself for it.
        assert.equal(hasOverdueWork([entry({ lessonsToday: 5 })]), false);
    });

    it('looks across every school, not only the first', () => {
        assert.equal(
            hasOverdueWork([entry(), entry({ outstandingDocumentation: 1 })]),
            true,
        );
    });

    it('is false when there is no work at all', () => {
        assert.equal(hasOverdueWork([]), false);
    });
});
