import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    canStudentCancelLesson,
    canStudentModifyLesson,
    formatStudentLessonPolicyLine,
} from '@/app/(dashboard)/moje-kursy/calendar/student-lesson-policy';

describe('canStudentModifyLesson', () => {
    const now = new Date('2026-07-03T12:00:00+02:00');

    it('allows a change when the start is outside the policy window', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-05T12:00:00+02:00'),
                24,
                now,
            ),
            true,
        );
    });

    it('blocks a change inside the policy window', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-04T11:59:00+02:00'),
                24,
                now,
            ),
            false,
        );
    });

    it('allows a change exactly at the window boundary', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-04T12:00:00+02:00'),
                24,
                now,
            ),
            true,
        );
    });

    it('allows changes right up to the lesson start when the policy is 0 h', () => {
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-03T12:00:01+02:00'),
                0,
                now,
            ),
            true,
        );
        assert.equal(
            canStudentModifyLesson(
                new Date('2026-07-03T11:59:59+02:00'),
                0,
                now,
            ),
            false,
        );
    });
});

describe('canStudentCancelLesson', () => {
    const now = new Date('2026-07-03T12:00:00+02:00');

    it('allows cancelling right up to the lesson start (also inside the policy window)', () => {
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T12:00:01+02:00'), now),
            true,
        );
    });

    it('blocks cancelling from the lesson start onwards', () => {
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T12:00:00+02:00'), now),
            false,
        );
        assert.equal(
            canStudentCancelLesson(new Date('2026-07-03T11:00:00+02:00'), now),
            false,
        );
    });
});

describe('formatStudentLessonPolicyLine', () => {
    it('describes the window in hours', () => {
        assert.equal(
            formatStudentLessonPolicyLine(24),
            'Możesz odwołać lub przełożyć jazdę najpóźniej 24 godz. przed startem.',
        );
    });

    it('states that changes are possible up to the start when the policy is 0 h', () => {
        assert.equal(
            formatStudentLessonPolicyLine(0),
            'Możesz odwołać lub przełożyć jazdę do jej startu.',
        );
    });
});
