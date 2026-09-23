import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { pickCurrentCourse } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/panel-course';

const course = (
    uuid: string,
    startedAt: string,
    status: MyCourse['status'] = 'ACTIVE',
): MyCourse => ({ uuid, startedAt: new Date(startedAt), status }) as MyCourse;

// The same six situations are checked in the mobile feed
// (apps/mobile/src/features/feed/tasks.test.ts), with the same data and the
// same expected course: one rule, two apps.
describe('pickCurrentCourse', () => {
    it('takes the only course the learner has', () => {
        const picked = pickCurrentCourse([course('only', '2026-06-27')]);

        assert.equal(picked?.uuid, 'only');
    });

    it('ignores a suspended and a finished course while one is active', () => {
        const picked = pickCurrentCourse([
            course('suspended', '2025-01-10', 'SUSPENDED'),
            course('finished', '2024-03-01', 'INACTIVE'),
            course('active', '2026-06-27'),
        ]);

        assert.equal(picked?.uuid, 'active');
    });

    it('falls back to the earliest course when none is active', () => {
        const picked = pickCurrentCourse([
            course('later', '2026-01-10', 'SUSPENDED'),
            course('earlier', '2025-03-01', 'INACTIVE'),
        ]);

        assert.equal(picked?.uuid, 'earlier');
    });

    it('has nothing to show for a learner without courses', () => {
        assert.equal(pickCurrentCourse([]), null);
    });

    it('takes the earlier start when two courses are active', () => {
        // The header says "pokazujemy ten rozpoczęty najwcześniej", and the
        // list arrives newest first, so taking the first entry contradicted it.
        const picked = pickCurrentCourse([
            course('newer', '2026-08-12'),
            course('older', '2026-06-27'),
        ]);

        assert.equal(picked?.uuid, 'older');
    });

    it('breaks a same-day tie by uuid, not by the order the API sent', () => {
        const picked = pickCurrentCourse([
            course('b-course', '2026-06-27'),
            course('a-course', '2026-06-27'),
        ]);

        assert.equal(picked?.uuid, 'a-course');
    });
});
