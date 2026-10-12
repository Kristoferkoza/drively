import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawAvailabilityChangePreviewSchema } from '@/lib/availability';

const preview = (conflict: Record<string, unknown>) => ({
    has_lesson_conflicts: true,
    conflicting_lessons_count: 1,
    conflicting_lessons: [
        {
            uuid: '00000000-0000-4000-8000-000000000001',
            date: '2026-10-14',
            from: '10:00',
            to: '11:30',
            student_name: 'Kursant poza Twoim zasięgiem',
            summary: '14.10.2026 10:00-11:30 (kursant poza Twoim zasięgiem)',
            ...conflict,
        },
    ],
    extra_availability_overlaps: [],
});

describe('availability change preview', () => {
    it('accepts a lesson the reader may not open, without its payload', () => {
        const parsed = rawAvailabilityChangePreviewSchema.parse(
            preview({ lesson: null }),
        );

        assert.equal(parsed.conflictingLessons[0]?.lesson, null);
    });

    it('refuses a conflict that says nothing about its lesson', () => {
        assert.equal(
            rawAvailabilityChangePreviewSchema.safeParse(preview({})).success,
            false,
        );
    });
});
