import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const pageSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/page.tsx',
    'utf8',
);
const listSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseList.tsx',
    'utf8',
);

describe('my courses with a pending join request', () => {
    it('reads the pending requests beside the courses', () => {
        assert.match(pageSource, /getPendingJoinRequests\(\)/);
        assert.match(pageSource, /pendingJoinRequests=\{pendingJoinRequests\}/);
    });

    it('shows a waiting join request instead of the empty course list', () => {
        const request = listSource.indexOf('<JoinRequestBlock');
        const empty = listSource.indexOf('<NoCoursesEmptyState');

        assert.ok(request > 0, 'the list renders the join request block');
        assert.ok(
            empty > request,
            'the request is checked before "Brak kursów"',
        );
        assert.match(
            listSource,
            /sortedCourses\.length === 0 && pendingJoinRequests\.length > 0/,
        );
    });
});
