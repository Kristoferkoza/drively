import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { lessonDocumentationOutstandingItemSchema } from '@/lib/lesson/schemas/documentation';

describe('lessonDocumentationOutstandingItemSchema', () => {
    it('parses a backend item', () => {
        const parsed = lessonDocumentationOutstandingItemSchema.parse({
            lesson_uuid: '11111111-1111-4111-8111-111111111111',
            enrollment_uuid: '22222222-2222-4222-8222-222222222222',
            student_name: 'Jan Kowalski',
            instructor_name: 'Anna Nowak',
            lesson_date: '2026-06-20',
            ended_at: '2026-06-20T12:00:00Z',
            status: 'COMPLETED',
            due_level: 'INSTRUCTOR_OVERDUE',
            waiting_on: 'STUDENT',
        });
        assert.equal(parsed.studentName, 'Jan Kowalski');
        assert.equal(parsed.dueLevel, 'instructor_overdue');
        assert.equal(parsed.waitingOn, 'student');
        assert.equal(
            parsed.enrollmentUuid,
            '22222222-2222-4222-8222-222222222222',
        );
    });
});
