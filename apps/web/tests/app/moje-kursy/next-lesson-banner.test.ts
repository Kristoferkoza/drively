import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getNextLessonBanner } from '@/app/(dashboard)/moje-kursy/lib/utils';

const course = (uuid: string, date: string, awaiting = false): MyCourse =>
    ({
        uuid,
        nextLesson: { uuid: `lesson-${uuid}`, date, startTime: '10:00' },
        nextLessonAwaitingSchoolConfirmation: awaiting,
    }) as unknown as MyCourse;

describe('getNextLessonBanner', () => {
    it('has no banner without a lesson in any course', () => {
        assert.equal(
            getNextLessonBanner([{ nextLesson: null } as unknown as MyCourse]),
            null,
        );
    });

    it('shows the nearest lesson as ahead when the backend does not flag it', () => {
        const banner = getNextLessonBanner([
            course('b', '2026-10-05'),
            course('a', '2026-10-02'),
        ]);

        assert.equal(banner?.lesson.uuid, 'lesson-a');
        assert.equal(banner?.awaitingEntry, false);
    });

    it('marks a lesson that ended unrecorded instead of presenting it as next', () => {
        const banner = getNextLessonBanner([
            course('future', '2026-10-05'),
            course('overdue', '2026-09-24', true),
        ]);

        assert.equal(banner?.lesson.uuid, 'lesson-overdue');
        assert.equal(banner?.awaitingEntry, true);
    });
});
