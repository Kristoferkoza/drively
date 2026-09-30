import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sortCoursesByStatus, type CourseStatus } from '@/lib/status/courses';

const course = (name: string, status: CourseStatus, startedAt: string) => ({
    name,
    status,
    startedAt: new Date(startedAt),
});

describe('sortCoursesByStatus', () => {
    it('puts the running course first, then suspended, then finished', () => {
        const sorted = sortCoursesByStatus([
            course('finished', 'INACTIVE', '2026-05-01'),
            course('suspended', 'SUSPENDED', '2026-04-01'),
            course('running', 'ACTIVE', '2026-01-01'),
        ]);

        assert.deepEqual(
            sorted.map(({ name }) => name),
            ['running', 'suspended', 'finished'],
        );
    });

    it('orders courses of one status from the newest start', () => {
        const courses = [
            course('older', 'INACTIVE', '2025-02-01'),
            course('newer', 'INACTIVE', '2026-02-01'),
        ];

        assert.deepEqual(
            sortCoursesByStatus(courses).map(({ name }) => name),
            ['newer', 'older'],
        );
        assert.equal(courses[0]?.name, 'older', 'the input stays as it was');
    });
});
