import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { formatLessonActionSubject } from '@/app/(dashboard)/szkoly/[slug]/lekcje/nadchodzace/components/lesson-action-dialog';

describe('formatLessonActionSubject', () => {
    it('names the student, the day and the hours of the lesson a dialog closes', () => {
        assert.equal(
            formatLessonActionSubject({
                studentName: 'Jan Kowalski',
                date: new Date('2026-10-02T00:00:00'),
                startTime: '13:00:00',
                endTime: '14:30:00',
            }),
            'Jan Kowalski · 02.10.2026 · 13:00-14:30',
        );
    });
});
