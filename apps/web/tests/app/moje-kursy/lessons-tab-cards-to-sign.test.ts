import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal path relative to the runner's cwd (`apps/web`).
const lessonsTabSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/[uuid]/jazdy/page.tsx',
    'utf8',
);

describe('lessons tab', () => {
    it('asks for the signature on cards waiting for the learner', () => {
        assert.match(lessonsTabSource, /<CourseLessonCardsToSignCard\b/);
        assert.match(lessonsTabSource, /getMyCourseLessonCards\(uuid\)/);
        assert.match(
            lessonsTabSource,
            /signAction=\{signMyCourseLessonCardAction\}/,
        );
    });
});
