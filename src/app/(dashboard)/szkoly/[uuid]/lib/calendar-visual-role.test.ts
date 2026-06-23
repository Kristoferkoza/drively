import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSchoolScheduleCalendarVisualRole } from './calendar-visual-role';

describe('school calendar visual roles', () => {
    it('renders school and instructor availability as separate background layers', () => {
        assert.equal(
            getSchoolScheduleCalendarVisualRole({
                type: 'school_availability',
            }),
            'background',
        );
        assert.equal(
            getSchoolScheduleCalendarVisualRole({
                type: 'instructor_availability',
            }),
            'background-overlay',
        );
        assert.equal(
            getSchoolScheduleCalendarVisualRole({ type: 'bookable_slot' }),
            'event',
        );
    });
});
