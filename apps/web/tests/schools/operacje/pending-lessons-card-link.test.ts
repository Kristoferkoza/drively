import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal path relative to the runner's cwd (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/operacje/components/MyPendingLessonsCard.tsx',
    'utf8',
);

describe('lessons waiting to be settled', () => {
    it('open the tab where the lesson is settled, not the learner lessons', () => {
        assert.match(
            cardSource,
            /const settlementHref = schoolRoutes\.lessonTab\.format\(\{\s*schoolSlug,\s*tab: 'rozliczenia',/,
        );
        assert.match(cardSource, /href=\{settlementHref\}/);
        assert.doesNotMatch(cardSource, /schoolRoutes\.studentTab/);
    });
});
