import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { pickPanelCourse } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/panel-course';

const course = (
    uuid: string,
    startedAt: string,
    status: MyCourse['status'] = 'ACTIVE',
): MyCourse => ({ uuid, startedAt: new Date(startedAt), status }) as MyCourse;

describe('pickPanelCourse', () => {
    it('picks the course that started first, whatever the API order', () => {
        // The header says "pokazujemy ten rozpoczęty najwcześniej", and the
        // list arrives newest first, so taking the first entry contradicted it.
        const picked = pickPanelCourse([
            course('newer', '2026-08-12'),
            course('older', '2026-06-27'),
        ]);

        assert.equal(picked?.uuid, 'older');
    });

    it('ignores a finished course while an active one exists', () => {
        const picked = pickPanelCourse([
            course('finished', '2025-08-11', 'INACTIVE'),
            course('active', '2026-06-27'),
        ]);

        assert.equal(picked?.uuid, 'active');
    });

    it('falls back to the finished courses when nothing is active', () => {
        const picked = pickPanelCourse([
            course('later', '2026-01-10', 'INACTIVE'),
            course('earlier', '2025-03-01', 'INACTIVE'),
        ]);

        assert.equal(picked?.uuid, 'earlier');
    });

    it('has nothing to show for a learner without courses', () => {
        assert.equal(pickPanelCourse([]), null);
    });
});
